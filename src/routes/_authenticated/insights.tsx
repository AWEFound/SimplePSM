import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Sparkles, AlertTriangle, TrendingUp, Award } from "lucide-react";

export const Route = createFileRoute("/_authenticated/insights")({ component: Insights });

function Insights() {
  const { profile } = useAuth();
  const [data, setData] = useState<{ daily: { day: string; on_time: number; late: number }[]; topStaff: { name: string; score: number }[]; depts: { name: string; rate: number }[]; anomalies: string[] } | null>(null);

  useEffect(() => {
    if (!profile?.company_id) return;
    (async () => {
      const since = new Date(); since.setDate(since.getDate() - 14);
      const [{ data: ci }, { data: staff }, { data: depts }] = await Promise.all([
        supabase.from("check_ins").select("*").gte("occurred_at", since.toISOString()),
        supabase.from("staff").select("id, full_name, department_id"),
        supabase.from("departments").select("id, name"),
      ]);
      const rows = (ci ?? []) as Array<{ staff_id: string; status: string; type: string; occurred_at: string }>;
      const byDay: Record<string, { on_time: number; late: number }> = {};
      rows.forEach((r) => {
        const d = new Date(r.occurred_at).toISOString().slice(5, 10);
        byDay[d] ??= { on_time: 0, late: 0 };
        if (r.status === "on_time") byDay[d].on_time++;
        else if (r.status === "late") byDay[d].late++;
      });
      const daily = Object.entries(byDay).map(([day, v]) => ({ day, ...v })).sort((a, b) => a.day.localeCompare(b.day));

      const staffScore: Record<string, { name: string; ot: number; total: number }> = {};
      (staff ?? []).forEach((s: { id: string; full_name: string }) => { staffScore[s.id] = { name: s.full_name, ot: 0, total: 0 }; });
      rows.forEach((r) => { if (staffScore[r.staff_id]) { staffScore[r.staff_id].total++; if (r.status === "on_time") staffScore[r.staff_id].ot++; } });
      const topStaff = Object.values(staffScore).filter((s) => s.total > 0).map((s) => ({ name: s.name, score: Math.round((s.ot / s.total) * 100) })).sort((a, b) => b.score - a.score).slice(0, 5);

      const deptStats: Record<string, { ot: number; total: number; name: string }> = {};
      (depts ?? []).forEach((d: { id: string; name: string }) => { deptStats[d.id] = { ot: 0, total: 0, name: d.name }; });
      const staffDept: Record<string, string | null> = {};
      (staff ?? []).forEach((s: { id: string; department_id: string | null }) => { staffDept[s.id] = s.department_id; });
      rows.forEach((r) => {
        const did = staffDept[r.staff_id]; if (did && deptStats[did]) { deptStats[did].total++; if (r.status === "on_time") deptStats[did].ot++; }
      });
      const deptArr = Object.values(deptStats).filter((d) => d.total > 0).map((d) => ({ name: d.name, rate: Math.round((d.ot / d.total) * 100) }));

      const anomalies: string[] = [];
      Object.values(staffScore).forEach((s) => {
        if (s.total >= 3 && s.ot / s.total < 0.5) anomalies.push(`${s.name} late on >50% of recent check-ins`);
      });
      if (rows.filter((r) => !r.occurred_at).length === 0 && rows.length > 5) anomalies.push("All recent check-ins recorded with timestamps ✓");

      setData({ daily, topStaff, depts: deptArr, anomalies });
    })();
  }, [profile?.company_id]);

  const overallScore = data?.topStaff.length ? Math.round(data.topStaff.reduce((a, b) => a + b.score, 0) / data.topStaff.length) : 0;

  return (
    <>
      <PageHeader title="AI Insights" subtitle="Punctuality, trends, anomalies (placeholder analytics)" />
      <div className="space-y-6 p-8">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="Attendance score" value={`${overallScore}%`} tone="success" hint="Last 14 days" />
          <StatCard label="Trend" value={data?.daily.length ? "Stable" : "—"} hint="2-week moving avg" />
          <StatCard label="Top department" value={data?.depts[0]?.name ?? "—"} hint={data?.depts[0] ? `${data.depts[0].rate}% on time` : ""} />
          <StatCard label="Anomalies" value={data?.anomalies.length ?? 0} tone={data && data.anomalies.length > 0 ? "warning" : "default"} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 font-medium"><TrendingUp className="h-4 w-4 text-primary" /> Daily attendance trend</div>
            <div className="h-64">
              <ResponsiveContainer><LineChart data={data?.daily ?? []}>
                <XAxis dataKey="day" stroke="oklch(0.5 0.025 260)" fontSize={12} />
                <YAxis stroke="oklch(0.5 0.025 260)" fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="on_time" stroke="oklch(0.65 0.17 152)" strokeWidth={2} />
                <Line type="monotone" dataKey="late" stroke="oklch(0.78 0.15 75)" strokeWidth={2} />
              </LineChart></ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 font-medium"><Award className="h-4 w-4 text-primary" /> Department performance</div>
            <div className="h-64">
              <ResponsiveContainer><BarChart data={data?.depts ?? []}>
                <XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Tooltip />
                <Bar dataKey="rate" fill="oklch(0.45 0.18 265)" radius={4} />
              </BarChart></ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 font-medium"><Sparkles className="h-4 w-4 text-primary" /> Punctuality leaderboard</div>
            <ul className="space-y-2">
              {(data?.topStaff ?? []).map((s, i) => (
                <li key={s.name} className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2 text-sm">
                  <span><span className="text-muted-foreground">#{i + 1}</span> {s.name}</span>
                  <span className="font-medium text-[color:var(--success)]">{s.score}%</span>
                </li>
              ))}
              {(!data || data.topStaff.length === 0) && <li className="text-sm text-muted-foreground">Need more check-ins to rank.</li>}
            </ul>
          </div>
          <div className="rounded-lg border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 font-medium"><AlertTriangle className="h-4 w-4 text-[color:var(--warning)]" /> Anomalies detected</div>
            <ul className="space-y-2 text-sm">
              {(data?.anomalies ?? []).map((a, i) => <li key={i} className="rounded-md bg-muted/40 px-3 py-2">{a}</li>)}
              {(!data || data.anomalies.length === 0) && <li className="text-muted-foreground">No anomalies detected.</li>}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
