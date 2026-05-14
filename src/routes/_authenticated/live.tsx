import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader, StatusPill, StatCard } from "@/components/ui-bits";
import { fmtTime } from "@/lib/format";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

export const Route = createFileRoute("/_authenticated/live")({ component: Live });

const icon = L.divIcon({
  html: `<div style="width:14px;height:14px;border-radius:50%;background:oklch(0.65 0.17 152);box-shadow:0 0 0 4px oklch(0.65 0.17 152 / 0.25)"></div>`,
  className: "",
  iconSize: [14, 14],
});

type Row = { id: string; staff_id: string; type: string; status: string; occurred_at: string; gps_lat: number | null; gps_lng: number | null };

function Live() {
  const { profile } = useAuth();
  const [feed, setFeed] = useState<Row[]>([]);
  const [staffMap, setStaffMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!profile?.company_id) return;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    (async () => {
      const [{ data: ci }, { data: st }] = await Promise.all([
        supabase.from("check_ins").select("*").gte("occurred_at", start.toISOString()).order("occurred_at", { ascending: false }),
        supabase.from("staff").select("id, full_name"),
      ]);
      setFeed((ci as Row[]) ?? []);
      const m: Record<string, string> = {};
      (st ?? []).forEach((s: { id: string; full_name: string }) => { m[s.id] = s.full_name; });
      setStaffMap(m);
    })();

    const ch = supabase.channel("live-checkins")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "check_ins" }, (payload) => {
        setFeed((f) => [payload.new as Row, ...f]);
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [profile?.company_id]);

  const withGps = feed.filter((c) => c.gps_lat && c.gps_lng);
  const center: [number, number] = withGps.length ? [withGps[0].gps_lat!, withGps[0].gps_lng!] : [0, 0];
  const active = new Set(feed.filter((c) => c.type === "in").map((c) => c.staff_id)).size;

  return (
    <>
      <PageHeader title="Live monitoring" subtitle="Real-time check-ins and locations" />
      <div className="space-y-6 p-8">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Active staff" value={active} tone="success" />
          <StatCard label="Events today" value={feed.length} />
          <StatCard label="With GPS" value={withGps.length} />
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 h-[420px] overflow-hidden rounded-lg border">
            {withGps.length > 0 ? (
              <MapContainer center={center} zoom={12} className="h-full w-full">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
                {withGps.map((c) => (
                  <Marker key={c.id} position={[c.gps_lat!, c.gps_lng!]} icon={icon}>
                    <Popup>
                      <strong>{staffMap[c.staff_id] ?? "Unknown"}</strong><br />
                      {c.type} · {c.status}<br />
                      {fmtTime(c.occurred_at)}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-muted-foreground">No GPS data yet today</div>
            )}
          </div>
          <div className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3 font-medium">Live feed</div>
            <ul className="max-h-[380px] divide-y overflow-auto">
              {feed.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">Waiting for activity…</li>}
              {feed.map((c) => (
                <li key={c.id} className="px-4 py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{staffMap[c.staff_id] ?? "Unknown"}</span>
                    <span className="text-xs text-muted-foreground">{fmtTime(c.occurred_at)}</span>
                  </div>
                  <div className="mt-1 flex gap-2"><StatusPill status={c.type} /><StatusPill status={c.status} /></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
