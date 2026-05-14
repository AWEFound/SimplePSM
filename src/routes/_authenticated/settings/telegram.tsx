import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { sendTelegramTest } from "@/lib/telegram.functions";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Send, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings/telegram")({ component: TelegramSettings });

type Settings = {
  company_id: string;
  hr_group_id: string | null;
  alert_group_id: string | null;
  notify_realtime: boolean;
  notify_daily_summary: boolean;
  notify_monthly_report: boolean;
  notify_absences: boolean;
};

function TelegramSettings() {
  const { profile } = useAuth();
  const test = useServerFn(sendTelegramTest);
  const [s, setS] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile?.company_id) return;
    supabase.from("telegram_settings").select("*").eq("company_id", profile.company_id).maybeSingle().then(({ data }) => {
      setS((data as Settings) ?? {
        company_id: profile.company_id!, hr_group_id: "", alert_group_id: "",
        notify_realtime: true, notify_daily_summary: true, notify_monthly_report: true, notify_absences: true,
      });
    });
  }, [profile?.company_id]);

  const save = async () => {
    if (!s) return;
    setBusy(true);
    const { error } = await supabase.from("telegram_settings").upsert(s, { onConflict: "company_id" });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Saved");
  };
  const testChat = async (chatId: string | null) => {
    if (!chatId) return toast.error("Set a chat ID first");
    try { await test({ data: { chatId } }); toast.success("Test message sent"); } catch (e) { toast.error((e as Error).message); }
  };

  if (!s) return null;
  return (
    <>
      <PageHeader title="Telegram settings" subtitle="Configure groups and notification preferences" />
      <div className="space-y-6 p-8 max-w-3xl">
        <div className="rounded-lg border bg-success/5 border-success/30 p-4 text-sm">
          <CheckCircle2 className="mr-2 inline h-4 w-4 text-[color:var(--success)]" />
          Pulse is connected to Telegram via the workspace bot. Add it to your group, make it admin, then paste the group's chat ID below. (Tip: use <code>@RawDataBot</code> to get group IDs.)
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-5">
          <h3 className="font-medium">Groups</h3>
          <div>
            <label className="text-sm font-medium">Real-time alerts group ID</label>
            <div className="mt-1 flex gap-2">
              <input value={s.alert_group_id ?? ""} onChange={(e) => setS({ ...s, alert_group_id: e.target.value })} placeholder="-1001234567890" className="flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
              <button onClick={() => testChat(s.alert_group_id)} className="rounded-md border px-3 text-sm hover:bg-accent"><Send className="h-4 w-4" /></button>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">HR group ID (summaries & reports)</label>
            <div className="mt-1 flex gap-2">
              <input value={s.hr_group_id ?? ""} onChange={(e) => setS({ ...s, hr_group_id: e.target.value })} placeholder="-1009876543210" className="flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
              <button onClick={() => testChat(s.hr_group_id)} className="rounded-md border px-3 text-sm hover:bg-accent"><Send className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-lg border bg-card p-5">
          <h3 className="font-medium">Notification preferences</h3>
          {([
            ["notify_realtime", "Real-time check-in alerts"],
            ["notify_daily_summary", "Daily attendance summary"],
            ["notify_monthly_report", "Monthly HR report"],
            ["notify_absences", "Absence alerts"],
          ] as const).map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center justify-between rounded-md py-2">
              <span className="text-sm">{label}</span>
              <input type="checkbox" checked={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.checked })} className="h-4 w-4" />
            </label>
          ))}
        </div>

        <button disabled={busy} onClick={save} className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy ? "Saving…" : "Save settings"}</button>
      </div>
    </>
  );
}
