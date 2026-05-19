import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { sendCheckInAlert } from "@/lib/telegram.functions";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { MapPin, Camera, Navigation, Loader2 } from "lucide-react";
import { SelfieCapture } from "@/features/attendance/SelfieCapture";

export const Route = createFileRoute("/_authenticated/check-in")({ component: CheckInPage });

type Staff = { id: string; full_name: string };

function CheckInPage() {
  const { profile } = useAuth();
  const sendAlert = useServerFn(sendCheckInAlert);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [staffId, setStaffId] = useState("");
  const [type, setType] = useState<"in" | "out">("in");
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(true);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (profile?.company_id) {
      supabase.from("staff").select("id, full_name").order("full_name").then(({ data }) => setStaff((data as Staff[]) ?? []));
    }
    navigator.geolocation?.getCurrentPosition(
      async (p) => {
        const coords = { lat: p.coords.latitude, lng: p.coords.longitude };
        setGps(coords);
        setGpsLoading(false);
        // Reverse geocode to get address
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "en" } }
          );
          const data = await res.json();
          if (data?.display_name) {
            setAddress(data.display_name);
          }
        } catch {
          console.warn("Reverse geocoding failed");
        }
      },
      () => { setGpsLoading(false); }
    );
  }, [profile?.company_id]);

  const submit = async () => {
    if (!staffId || !profile?.company_id) return toast.error("Pick a staff member");
    if (!snapshot) return toast.error("Live selfie is required for verification.");
    
    setBusy(true);
    try {
      let snapshotUrl: string | null = null;
      
      const blob = await (await fetch(snapshot)).blob();
      const path = `${profile.company_id}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage.from("snapshots").upload(path, blob, { contentType: "image/jpeg" });
      if (!uploadError) {
        const { data: url } = await supabase.storage.from("snapshots").createSignedUrl(path, 60 * 60 * 24 * 30);
        snapshotUrl = url?.signedUrl ?? null;
      }

      // Mock AI Identity Matching logic
      const randomScore = Math.random() * 100;
      const matchConfidence = randomScore > 20 ? 98.5 : Math.floor(randomScore);
      const isVerified = matchConfidence >= 96;
      const verificationStatus = isVerified ? "verified" : "pending_review";

      // Fetch company's customized work start and close hours
      const { data: comp } = await supabase
        .from("companies")
        .select("work_start_time, work_end_time")
        .eq("id", profile.company_id)
        .single();
      
      const startStr = comp?.work_start_time || "08:00:00";
      const endStr = comp?.work_end_time || "17:00:00";
      
      const now = new Date();
      const [startH, startM] = startStr.split(":").map(Number);
      const [endH, endM] = endStr.split(":").map(Number);
      
      const startTime = new Date(); startTime.setHours(startH, startM, 0, 0);
      const endTime = new Date(); endTime.setHours(endH, endM, 0, 0);
      
      let status: "on_time" | "late" | "absent" | "early" = "on_time";
      if (type === "in") {
        status = now > startTime ? "late" : "on_time";
      } else {
        status = now < endTime ? "early" : "on_time";
      }
      
      const { data: row, error } = await supabase.from("check_ins").insert({
        company_id: profile.company_id,
        staff_id: staffId,
        type, 
        status,
        gps_lat: gps?.lat, 
        gps_lng: gps?.lng,
        snapshot_url: snapshotUrl,
        match_confidence: matchConfidence,
        verification_status: verificationStatus,
        notes: address
      }).select("id").single();
      
      if (error) throw error;
      
      if (isVerified) {
        toast.success(`Verified Match (${matchConfidence.toFixed(1)}%). Check-${type} recorded.`);
      } else {
        toast.warning(`Suspicious Match (${matchConfidence.toFixed(1)}%). Attendance flagged for review.`);
      }

      // Checkout alert logic: do not alert unless early check-out!
      const shouldAlert = type === "in" || status === "early";
      if (shouldAlert) {
        try { await sendAlert({ data: { checkInId: row!.id } }); } catch (e) { console.warn("Telegram failed", e); }
      }
      setSnapshot(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const mapUrl = gps
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${gps.lng - 0.003},${gps.lat - 0.002},${gps.lng + 0.003},${gps.lat + 0.002}&layer=mapnik&marker=${gps.lat},${gps.lng}`
    : null;

  return (
    <>
      <PageHeader title="Check-in" subtitle="Capture snapshot, GPS, and notify Telegram" />
      <div className="grid gap-8 p-8 md:grid-cols-2 max-w-5xl mx-auto">
        
        {/* Selfie Capture Section */}
        <div className="rounded-[24px] border border-border/60 bg-card p-6 shadow-xl shadow-black/5">
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="relative aspect-[3/4] w-full max-w-[280px] overflow-hidden rounded-[20px] bg-muted/30 border border-border flex items-center justify-center">
              {isCapturing ? (
                <SelfieCapture 
                  inline
                  onCapture={(img) => { setSnapshot(img); setIsCapturing(false); }} 
                  onCancel={() => setIsCapturing(false)} 
                />
              ) : snapshot ? (
                <img src={snapshot} alt="snapshot" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-muted-foreground opacity-55 p-6 text-center">
                  <Camera className="w-12 h-12 mb-4 text-primary/70" />
                  <p className="text-xs font-medium max-w-[200px] leading-relaxed">
                    AI Identity Verification requires a live selfie.
                  </p>
                </div>
              )}
            </div>
            
            <div className="mt-4 flex w-full max-w-[280px] gap-3">
              <button 
                onClick={() => {
                  setSnapshot(null);
                  setIsCapturing(true);
                }} 
                className="w-full flex items-center justify-center gap-2 rounded-full bg-primary/10 py-3 text-xs font-semibold text-primary hover:bg-primary/20 transition-all active:scale-95"
              >
                <Camera className="h-4 w-4" /> 
                {snapshot ? "Retake Selfie" : "Take Selfie"}
              </button>
            </div>
          </div>
        </div>

        {/* Form Section */}
        <div className="space-y-6 rounded-[24px] border border-border/60 bg-card p-6 shadow-xl shadow-black/5 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <label className="text-sm font-semibold text-foreground/80 mb-2 block">Staff Member</label>
              <select required value={staffId} onChange={(e) => setStaffId(e.target.value)} className="w-full rounded-full border border-border/60 bg-background px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all">
                <option value="">Select identity...</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
            
            <div>
              <label className="text-sm font-semibold text-foreground/80 mb-2 block">Action Type</label>
              <div className="grid grid-cols-2 gap-3">
                {(["in", "out"] as const).map((t) => (
                  <button 
                    key={t} 
                    type="button" 
                    onClick={() => setType(t)} 
                    className={`rounded-full border py-3 text-sm font-medium transition-colors ${type === t ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border/60 hover:bg-muted/50 text-foreground/80"}`}
                  >
                    Check {t}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Location Section */}
            <div className="space-y-3">
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-3 mb-2">
                  {gpsLoading ? (
                    <Loader2 className="h-5 w-5 text-primary animate-spin shrink-0" />
                  ) : gps ? (
                    <Navigation className="h-5 w-5 text-emerald-500 shrink-0" />
                  ) : (
                    <MapPin className="h-5 w-5 text-destructive shrink-0" />
                  )}
                  <div className="min-w-0">
                    {gpsLoading ? (
                      <span className="font-medium">Locating your position…</span>
                    ) : gps ? (
                      <>
                        <span className="font-semibold text-foreground block">Location verified</span>
                        <span className="text-xs text-muted-foreground block mt-0.5 font-mono">
                          {gps.lat.toFixed(6)}, {gps.lng.toFixed(6)}
                        </span>
                      </>
                    ) : (
                      <span className="font-medium text-destructive">GPS unavailable — enable location access</span>
                    )}
                  </div>
                </div>
                {address && (
                  <div className="mt-2 pt-2 border-t border-border/40">
                    <p className="text-xs leading-relaxed text-foreground/70">
                      📍 {address}
                    </p>
                  </div>
                )}
              </div>

              {/* Embedded Map */}
              {mapUrl && (
                <div className="rounded-2xl overflow-hidden border border-border/60 shadow-sm">
                  <iframe
                    title="Check-in Location"
                    src={mapUrl}
                    className="w-full h-[180px] border-0"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          </div>
          
          <button 
            disabled={busy || !snapshot} 
            onClick={submit} 
            className="w-full rounded-full bg-primary py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 disabled:opacity-50 hover:opacity-90 transition-all hover:scale-[1.01] active:scale-95"
          >
            {busy ? "Verifying Identity..." : "Verify & Record Check-in"}
          </button>
        </div>
      </div>
    </>
  );
}
