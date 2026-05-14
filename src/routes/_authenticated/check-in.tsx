import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { sendCheckInAlert } from "@/lib/telegram.functions";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Camera, MapPin } from "lucide-react";

export const Route = createFileRoute("/_authenticated/check-in")({ component: CheckInPage });

type Staff = { id: string; full_name: string };

function CheckInPage() {
  const { profile } = useAuth();
  const sendAlert = useServerFn(sendCheckInAlert);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [staffId, setStaffId] = useState("");
  const [type, setType] = useState<"in" | "out">("in");
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.company_id) {
      supabase.from("staff").select("id, full_name").order("full_name").then(({ data }) => setStaff((data as Staff[]) ?? []));
    }
    navigator.geolocation?.getCurrentPosition(
      (p) => setGps({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => {}
    );
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" } }).then((stream) => {
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
    }).catch(() => {});
    return () => {
      const s = videoRef.current?.srcObject as MediaStream | null;
      s?.getTracks().forEach((t) => t.stop());
    };
  }, [profile?.company_id]);

  const capture = () => {
    const v = videoRef.current; const c = canvasRef.current;
    if (!v || !c) return;
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    setSnapshot(c.toDataURL("image/jpeg", 0.8));
  };

  const submit = async () => {
    if (!staffId || !profile?.company_id) return toast.error("Pick a staff member");
    setBusy(true);
    try {
      let snapshotUrl: string | null = null;
      if (snapshot) {
        const blob = await (await fetch(snapshot)).blob();
        const path = `${profile.company_id}/${Date.now()}.jpg`;
        const { error } = await supabase.storage.from("snapshots").upload(path, blob, { contentType: "image/jpeg" });
        if (!error) {
          const { data: url } = await supabase.storage.from("snapshots").createSignedUrl(path, 60 * 60 * 24 * 30);
          snapshotUrl = url?.signedUrl ?? null;
        }
      }
      const hour = new Date().getHours();
      const status = type === "in" ? (hour >= 9 ? "late" : "on_time") : "on_time";
      const { data: row, error } = await supabase.from("check_ins").insert({
        company_id: profile.company_id,
        staff_id: staffId,
        type, status,
        gps_lat: gps?.lat, gps_lng: gps?.lng,
        snapshot_url: snapshotUrl,
      }).select("id").single();
      if (error) throw error;
      toast.success("Check-in recorded");
      try { await sendAlert({ data: { checkInId: row!.id } }); } catch (e) { console.warn("Telegram failed", e); }
      setSnapshot(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Check-in" subtitle="Capture snapshot, GPS, and notify Telegram" />
      <div className="grid gap-6 p-8 md:grid-cols-2">
        <div className="rounded-lg border bg-card p-5">
          <div className="aspect-video overflow-hidden rounded-md bg-black">
            {snapshot ? <img src={snapshot} alt="snapshot" className="h-full w-full object-cover" /> : <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />}
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <div className="mt-3 flex gap-2">
            <button onClick={capture} className="flex-1 rounded-md border py-2 text-sm hover:bg-accent"><Camera className="mr-1 inline h-4 w-4" /> Capture</button>
            {snapshot && <button onClick={() => setSnapshot(null)} className="rounded-md border px-3 text-sm hover:bg-accent">Retake</button>}
          </div>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-5">
          <div>
            <label className="text-sm font-medium">Staff member</label>
            <select required value={staffId} onChange={(e) => setStaffId(e.target.value)} className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm">
              <option value="">Select…</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Type</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["in", "out"] as const).map((t) => (
                <button key={t} type="button" onClick={() => setType(t)} className={`rounded-md border py-2 text-sm ${type === t ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                  Check {t}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
            <MapPin className="mr-1 inline h-3 w-3" />
            {gps ? `Location: ${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}` : "Locating…"}
          </div>
          <button disabled={busy} onClick={submit} className="w-full rounded-md bg-primary py-3 text-sm font-medium text-primary-foreground disabled:opacity-50">
            {busy ? "Recording…" : "Record check-in"}
          </button>
        </div>
      </div>
    </>
  );
}
