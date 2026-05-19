import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Check, X, ShieldAlert, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/hr-reviews")({
  component: HRReviewsPage,
});

type ReviewableCheckIn = {
  id: string;
  occurred_at: string;
  snapshot_url: string | null;
  match_confidence: number | null;
  staff: {
    full_name: string;
    photo_url: string | null;
    departments: { name: string } | null;
  } | null;
};

function HRReviewsPage() {
  const { profile } = useAuth();
  const [flagged, setFlagged] = useState<ReviewableCheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFlagged = async () => {
    if (!profile?.company_id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("check_ins")
      .select(`
        id, occurred_at, snapshot_url, match_confidence,
        staff:staff_id(full_name, photo_url, departments:department_id(name))
      `)
      .eq("company_id", profile.company_id)
      // @ts-ignore
      .eq("verification_status", "pending_review")
      .order("occurred_at", { ascending: false });

    if (error) {
      toast.error("Failed to load reviews");
    } else {
      setFlagged(data as unknown as ReviewableCheckIn[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchFlagged();
  }, [profile?.company_id]);

  const handleAction = async (id: string, action: "verified" | "rejected") => {
    const { error } = await supabase
      .from("check_ins")
      // @ts-ignore
      .update({ verification_status: action })
      .eq("id", id);
      
    if (error) {
      toast.error("Failed to update status");
    } else {
      toast.success(`Attendance ${action === "verified" ? "Approved" : "Rejected"}`);
      setFlagged((prev) => prev.filter((f) => f.id !== id));
    }
  };

  return (
    <>
      <PageHeader 
        title="AI Identity Reviews" 
        subtitle="Review check-ins flagged for low facial similarity" 
      />
      
      <div className="p-8 max-w-7xl mx-auto">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : flagged.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] border border-border/60 bg-card py-20 shadow-sm">
            <div className="rounded-full bg-success/10 p-4 mb-4">
              <Check className="h-8 w-8 text-success" />
            </div>
            <h3 className="text-xl font-semibold">All clear!</h3>
            <p className="mt-2 text-muted-foreground max-w-sm text-center">
              There are no pending identity reviews. The AI verification system has approved all recent check-ins.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {flagged.map((item) => (
              <div key={item.id} className="overflow-hidden rounded-[24px] border border-destructive/20 bg-card shadow-xl shadow-destructive/5 flex flex-col">
                <div className="p-4 border-b border-border bg-destructive/5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-destructive">
                    <ShieldAlert className="h-4 w-4" />
                    <span className="text-sm font-semibold">Suspicious Match</span>
                  </div>
                  <span className="text-xs font-bold rounded-full bg-destructive/10 text-destructive px-2 py-1">
                    {item.match_confidence?.toFixed(1) ?? "0"}% Match
                  </span>
                </div>
                
                <div className="p-5 flex-1 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-lg">{item.staff?.full_name}</h3>
                      <p className="text-sm text-muted-foreground">{item.staff?.departments?.name ?? "No Dept"}</p>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      {new Date(item.occurred_at).toLocaleDateString()}<br/>
                      {new Date(item.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider ml-1">Registered</span>
                      <div className="aspect-[3/4] rounded-[16px] overflow-hidden bg-muted border border-border/50">
                        {item.staff?.photo_url ? (
                          <img src={item.staff.photo_url} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground/50 text-xs">No Photo</div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-destructive tracking-wider ml-1">Live Capture</span>
                      <div className="aspect-[3/4] rounded-[16px] overflow-hidden bg-muted border border-destructive/30">
                        {item.snapshot_url ? (
                          <img src={item.snapshot_url} alt="Live Capture" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground/50 text-xs">No Photo</div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-warning/10 border border-warning/20 rounded-xl p-3 flex gap-3 text-sm text-warning-foreground mt-4">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="text-xs leading-relaxed">
                      The AI detected facial discrepancies. Please visually compare the live capture to the registered profile.
                    </p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 p-3 gap-2 bg-muted/20 border-t border-border/50">
                  <button 
                    onClick={() => handleAction(item.id, "rejected")}
                    className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <X className="w-4 h-4" /> Reject
                  </button>
                  <button 
                    onClick={() => handleAction(item.id, "verified")}
                    className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-success hover:bg-success/10 transition-colors"
                  >
                    <Check className="w-4 h-4" /> Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
