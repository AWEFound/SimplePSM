import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { sendTelegramTest } from "@/lib/telegram.functions";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Send, CheckCircle2, HelpCircle, Clock, ShieldAlert } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export const Route = createFileRoute("/_authenticated/settings/telegram")({ component: WorkspaceSettings });

type Settings = {
  company_id: string;
  hr_group_id: string | null;
  alert_group_id: string | null;
  notify_realtime: boolean;
  notify_daily_summary: boolean;
  notify_monthly_report: boolean;
  notify_absences: boolean;
};

function WorkspaceSettings() {
  const { profile } = useAuth();
  const test = useServerFn(sendTelegramTest);
  const [s, setS] = useState<Settings | null>(null);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    if (!profile.company_id) {
      setLoading(false);
      return;
    }
    
    const loadTelegram = supabase
      .from("telegram_settings")
      .select("*")
      .eq("company_id", profile.company_id)
      .maybeSingle();

    const loadCompany = supabase
      .from("companies")
      .select("work_start_time, work_end_time")
      .eq("id", profile.company_id)
      .single();

    Promise.all([loadTelegram, loadCompany]).then(([{ data: tgData }, { data: compData }]) => {
      setS((tgData as Settings) ?? {
        company_id: profile.company_id!,
        hr_group_id: "",
        alert_group_id: "",
        notify_realtime: true,
        notify_daily_summary: true,
        notify_monthly_report: true,
        notify_absences: true,
      });
      if (compData) {
        setStartTime(compData.work_start_time?.slice(0, 5) || "08:00");
        setEndTime(compData.work_end_time?.slice(0, 5) || "17:00");
      }
      setLoading(false);
    });
  }, [profile]);

  const save = async () => {
    if (!s || !profile?.company_id) return;
    setBusy(true);
    try {
      // 1. Save Telegram Settings
      const { error: tgError } = await supabase.from("telegram_settings").upsert(s, { onConflict: "company_id" });
      if (tgError) throw tgError;

      // 2. Save Company Work hours
      const { error: compError } = await supabase
        .from("companies")
        .update({
          work_start_time: startTime + ":00",
          work_end_time: endTime + ":00"
        })
        .eq("id", profile.company_id);
      
      if (compError) throw compError;

      toast.success("Workspace settings updated successfully!");
    } catch (err) {
      console.error("[Settings Save] Error:", err);
      toast.error(`Save failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const testChat = async (chatId: string | null) => {
    if (!chatId) return toast.error("Set a chat ID first");
    try {
      await test({ data: { chatId } });
      toast.success("Test message sent");
    } catch (e) {
      console.error("[TG Test] Error:", e);
      toast.error((e as Error).message);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Workspace Settings" subtitle="Configure organization work hours, groups, and alerts" />
        <div className="p-8 text-sm text-muted-foreground flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading settings…
        </div>
      </>
    );
  }

  if (!profile?.company_id) {
    return (
      <>
        <PageHeader title="Workspace Settings" subtitle="Configure organization work hours, groups, and alerts" />
        <div className="p-8 text-sm text-destructive flex items-center gap-2">
          <ShieldAlert className="h-5 w-5" />
          You must set up a workspace before configuring settings.
        </div>
      </>
    );
  }

  if (!s) return null;

  return (
    <>
      <PageHeader title="Workspace Settings" subtitle="Configure organization work hours, groups, and alerts" />
      <div className="space-y-6 p-8 max-w-3xl mx-auto">
        
        {/* Custom Company Work Hours */}
        <div className="space-y-4 rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" /> Customized Work Hours
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Set the official start and end times for check-in analysis. If staff check in after start time they are marked <b>Late</b>. If they check out before close time they are marked <b>Early</b> (which triggers a Telegram alert).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            <div>
              <label className="text-xs font-semibold text-foreground/80 block mb-1.5">Work Start Time (Late Threshold)</label>
              <input 
                type="time" 
                value={startTime} 
                onChange={(e) => setStartTime(e.target.value)} 
                className="w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all" 
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground/80 block mb-1.5">Work Close Time (Checkout Threshold)</label>
              <input 
                type="time" 
                value={endTime} 
                onChange={(e) => setEndTime(e.target.value)} 
                className="w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all" 
              />
            </div>
          </div>
        </div>

        {/* Telegram Instructions Info */}
        <div className="rounded-2xl border bg-success/5 border-success/30 p-4 text-xs flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            Pulse is connected to Telegram via the workspace bot. Add it to your group, make it admin, then paste the group's chat ID below. (Tip: use <code>@ShowJsonBot</code> to get group IDs.)
          </div>
        </div>

        {/* Telegram Channels */}
        <div className="space-y-4 rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
          <h3 className="text-base font-bold">Telegram Channels</h3>
          <TooltipProvider>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold flex items-center gap-1.5 text-foreground/80">
                  Real-time alerts group ID
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <HelpCircle className="h-4 w-4 text-muted-foreground hover:text-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs p-3 leading-relaxed" side="top">
                      <p className="font-bold mb-1">To get a group ID:</p>
                      <ol className="list-decimal pl-4 space-y-1">
                        <li>Add <strong>@ShowJsonBot</strong> to your Telegram group.</li>
                        <li>It will instantly reply with a JSON message.</li>
                        <li>Look for the <code>"chat": {"{"} "id": -100... {"}"}</code> field.</li>
                        <li>Copy that number (including the minus sign) and paste it here.</li>
                        <li>You can kick @ShowJsonBot afterwards.</li>
                      </ol>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input value={s.alert_group_id ?? ""} onChange={(e) => setS({ ...s, alert_group_id: e.target.value })} placeholder="-1001234567890" className="flex-1 rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" />
                  <button onClick={() => testChat(s.alert_group_id)} className="rounded-xl border border-border/60 px-4 text-sm hover:bg-muted/50 transition-colors flex items-center justify-center shrink-0"><Send className="h-4 w-4" /></button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold flex items-center gap-1.5 text-foreground/80">
                  HR group ID (summaries & reports)
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <HelpCircle className="h-4 w-4 text-muted-foreground hover:text-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs p-3 leading-relaxed" side="top">
                      <p className="font-bold mb-1">To get a group ID:</p>
                      <ol className="list-decimal pl-4 space-y-1">
                        <li>Add <strong>@ShowJsonBot</strong> to your Telegram group.</li>
                        <li>It will instantly reply with a JSON message.</li>
                        <li>Look for the <code>"chat": {"{"} "id": -100... {"}"}</code> field.</li>
                        <li>Copy that number (including the minus sign) and paste it here.</li>
                        <li>You can kick @ShowJsonBot afterwards.</li>
                      </ol>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input value={s.hr_group_id ?? ""} onChange={(e) => setS({ ...s, hr_group_id: e.target.value })} placeholder="-1009876543210" className="flex-1 rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" />
                  <button onClick={() => testChat(s.hr_group_id)} className="rounded-xl border border-border/60 px-4 text-sm hover:bg-muted/50 transition-colors flex items-center justify-center shrink-0"><Send className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          </TooltipProvider>
        </div>

        {/* Notification preferences */}
        <div className="space-y-3 rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
          <h3 className="text-base font-bold">Notification Preferences</h3>
          <div className="divide-y divide-border/40">
            {([
              ["notify_realtime", "Real-time check-in alerts"],
              ["notify_daily_summary", "Daily attendance summary"],
              ["notify_monthly_report", "Monthly HR report"],
              ["notify_absences", "Absence alerts"],
            ] as const).map(([k, label]) => (
              <label key={k} className="flex cursor-pointer items-center justify-between py-3">
                <span className="text-sm font-semibold text-foreground/80">{label}</span>
                <input type="checkbox" checked={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.checked })} className="h-4.5 w-4.5 rounded text-primary focus:ring-primary/20 border-border/60 cursor-pointer" />
              </label>
            ))}
          </div>
        </div>

        <button 
          disabled={busy} 
          onClick={save} 
          className="w-full rounded-full bg-primary py-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 disabled:opacity-50 hover:opacity-90 transition-all hover:scale-[1.01] active:scale-95"
        >
          {busy ? "Saving settings…" : "Save Workspace settings"}
        </button>
      </div>
    </>
  );
}
