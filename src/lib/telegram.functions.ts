import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function tg(path: string, body: Record<string, unknown>): Promise<unknown> {
  const envObj = typeof process !== "undefined" ? process["env"] : undefined;
  const tk = envObj ? envObj["TELEGRAM_API_KEY"] : undefined;
  if (!tk) throw new Error("Telegram Bot API key not configured");
  
  const r = await fetch(`https://api.telegram.org/bot${tk}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  
  const data = await r.json();
  
  // Handle group → supergroup migration automatically
  if (!r.ok && data?.parameters?.migrate_to_chat_id) {
    const newChatId = String(data.parameters.migrate_to_chat_id);
    console.log(`[Telegram] Group migrated, retrying with new chat ID: ${newChatId}`);
    return tg(path, { ...body, chat_id: newChatId });
  }
  
  if (!r.ok) throw new Error(`Telegram ${r.status}: ${JSON.stringify(data)}`);
  return data;
}

export const sendTelegramTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ chatId: z.string().min(1) }).parse(i))
  .handler(async ({ data }) => {
    await tg("sendMessage", { chat_id: data.chatId, text: "✅ Pulse is connected to this Telegram chat." });
    return { ok: true };
  });

export const sendCheckInAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) =>
    z.object({
      checkInId: z.string().uuid(),
    }).parse(i)
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: ci } = await supabase
      .from("check_ins")
      .select("*, staff:staff_id(full_name, department_id, departments:department_id(name))")
      .eq("id", data.checkInId)
      .single();
    if (!ci) throw new Error("Check-in not found");

    const { data: settings } = await supabase
      .from("telegram_settings")
      .select("*")
      .eq("company_id", ci.company_id)
      .maybeSingle();
    if (!settings?.notify_realtime || !settings.alert_group_id) return { sent: false };

    const staff = (ci as { staff?: { full_name?: string; departments?: { name?: string } } }).staff;
    const dept = staff?.departments?.name ?? "—";
    
    // AI Verification Status logic
    const isPendingReview = ci.verification_status === "pending_review";
    const emoji = isPendingReview ? "🚨" : (ci.status === "early" ? "⚠️" : (ci.type === "in" ? "🟢" : "🔵"));
    const statusText = ci.status === "late" ? "⚠️ Late" : ci.status === "on_time" ? "✅ On time" : ci.status === "early" ? "⚠️ Early Checkout" : ci.status;
    const statusLine = isPendingReview ? `🚨 <b>PENDING REVIEW</b> (Match Confidence: ${ci.match_confidence}%)\nStatus: ${statusText}` : `Status: ${statusText}`;
    
    // Resolve location name
    let locationName = ci.notes || "";
    if (!locationName && ci.gps_lat && ci.gps_lng) {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${ci.gps_lat}&lon=${ci.gps_lng}&zoom=18&addressdetails=1`,
          { headers: { "Accept-Language": "en", "User-Agent": "SimplePSM/1.0 (contact@simplepsm.com)" } }
        );
        const geoData = await res.json();
        if (geoData?.display_name) {
          locationName = geoData.display_name;
        }
      } catch (err) {
        console.warn("Server reverse geocoding failed in sendCheckInAlert:", err);
      }
    }

    const mapsUrl = ci.gps_lat && ci.gps_lng
      ? `https://maps.google.com/?q=${ci.gps_lat},${ci.gps_lng}`
      : null;

    let locationBlock = "📍 <b>Location:</b> No GPS";
    if (locationName) {
      locationBlock = `📍 <b>Location:</b> ${locationName}`;
      if (mapsUrl) {
        locationBlock += ` (<a href="${mapsUrl}">View on Map</a>)`;
      }
    } else if (mapsUrl) {
      locationBlock = `📍 <a href="${mapsUrl}">View on Map</a>`;
    }

    const text =
      `${emoji} <b>Check-${ci.type}: ${staff?.full_name ?? "Unknown"}</b>\n` +
      `🏢 <b>Department:</b> ${dept}\n` +
      `🕒 <b>Time:</b> ${new Date(ci.occurred_at).toLocaleString()}\n` +
      `${locationBlock}\n` +
      `${statusLine}`;

    if (ci.snapshot_url) {
      await tg("sendPhoto", { chat_id: settings.alert_group_id, photo: ci.snapshot_url, caption: text, parse_mode: "HTML" });
    } else {
      await tg("sendMessage", { chat_id: settings.alert_group_id, text, parse_mode: "HTML" });
    }
    return { sent: true };
  });

export const sendDailySummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const [{ data: settings }, { data: ci }, { count: total }] = await Promise.all([
      supabase.from("telegram_settings").select("*").maybeSingle(),
      supabase.from("check_ins").select("staff_id, status, type").gte("occurred_at", start.toISOString()),
      supabase.from("staff").select("id", { count: "exact", head: true }),
    ]);
    if (!settings?.hr_group_id) throw new Error("HR group not configured");
    const rows = (ci ?? []) as Array<{ staff_id: string; status: string; type: string }>;
    const checkedIn = new Set(rows.filter((r) => r.type === "in").map((r) => r.staff_id)).size;
    const late = rows.filter((r) => r.status === "late").length;
    const text =
      `📊 <b>Daily Attendance Summary</b>\n` +
      `📅 ${new Date().toLocaleDateString()}\n\n` +
      `👥 Total staff: ${total ?? 0}\n` +
      `✅ Checked in: ${checkedIn}\n` +
      `⚠️ Late: ${late}\n` +
      `❌ Absent: ${Math.max((total ?? 0) - checkedIn, 0)}`;
    await tg("sendMessage", { chat_id: settings.hr_group_id, text, parse_mode: "HTML" });
    return { ok: true };
  });
