import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader, StatCard, StatusPill } from "@/components/ui-bits";
import { fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

type CheckIn = { id: string; staff_id: string; type: string; status: string; occurred_at: string; gps_lat: number | null; gps_lng: number | null };

function Dashboard() {
  const { profile } = useAuth();
  const [today, setToday] = useState<CheckIn[]>([]);
  const [staffCount, setStaffCount] = useState(0);
  const [staffById, setStaffById] = useState<Record<string, { full_name: string }>>({});

  useEffect(() => {
    if (!profile?.company_id) return;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    (async () => {
      const [{ data: ci }, { data: st, count }] = await Promise.all([
        supabase.from("check_ins").select("*").gte("occurred_at", start.toISOString()).order("occurred_at", { ascending: false }),
        supabase.from("staff").select("id, full_name", { count: "exact" }),
      ]);
      setToday((ci as CheckIn[]) ?? []);
      setStaffCount(count ?? 0);
      const map: Record<string, { full_name: string }> = {};
      (st ?? []).forEach((s: { id: string; full_name: string }) => { map[s.id] = { full_name: s.full_name }; });
      setStaffById(map);
    })();
  }, [profile?.company_id]);

  const checkedIn = new Set(today.filter((c) => c.type === "in").map((c) => c.staff_id)).size;
  const late = today.filter((c) => c.status === "late").length;
  const onTime = today.filter((c) => c.status === "on_time").length;
  const absent = Math.max(staffCount - checkedIn, 0);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Today's attendance overview" />
      <div className="space-y-6 p-8">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="Total staff" value={staffCount} />
          <StatCard label="Checked in today" value={checkedIn} tone="success" />
          <StatCard label="Late arrivals" value={late} tone="warning" />
          <StatCard label="Absent" value={absent} tone="danger" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="On-time rate" value={today.length ? `${Math.round((onTime / today.length) * 100)}%` : "—"} hint="of today's check-ins" />
          <StatCard label="Total events today" value={today.length} />
          <StatCard label="Active right now" value={checkedIn - today.filter((c) => c.type === "out").length} hint="checked in, not out" />
        </div>

        <div className="rounded-lg border bg-card">
          <div className="border-b px-5 py-4 font-medium">Recent activity</div>
          {today.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-muted-foreground">No check-ins yet today.</div>
          ) : (
            <ul className="divide-y">
              {today.slice(0, 12).map((c) => (
                <li key={c.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <StatusPill status={c.type} />
                    <span className="font-medium">{staffById[c.staff_id]?.full_name ?? "Unknown"}</span>
                    <StatusPill status={c.status} />
                  </div>
                  <span className="text-muted-foreground">{fmtDateTime(c.occurred_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
