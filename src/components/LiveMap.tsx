import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { fmtTime } from "@/lib/format";

const icon = L.divIcon({
  html: `<div style="width:14px;height:14px;border-radius:50%;background:oklch(0.65 0.17 152);box-shadow:0 0 0 4px oklch(0.65 0.17 152 / 0.25)"></div>`,
  className: "",
  iconSize: [14, 14],
});

type Pt = { id: string; staff_id: string; type: string; status: string; occurred_at: string; gps_lat: number | null; gps_lng: number | null };

export default function LiveMap({ points, staffMap }: { points: Pt[]; staffMap: Record<string, string> }) {
  const center: [number, number] = [points[0].gps_lat!, points[0].gps_lng!];
  return (
    <MapContainer center={center} zoom={12} className="h-full w-full">
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
      {points.map((c) => (
        <Marker key={c.id} position={[c.gps_lat!, c.gps_lng!]} icon={icon}>
          <Popup>
            <strong>{staffMap[c.staff_id] ?? "Unknown"}</strong><br />
            {c.type} · {c.status}<br />
            {fmtTime(c.occurred_at)}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
