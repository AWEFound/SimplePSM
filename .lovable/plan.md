
# Attendance Management Platform

A multi-tenant staff attendance system with Telegram notifications, automated reporting, AI insight placeholders, and a live monitoring dashboard.

## Stack & Setup
- Enable **Lovable Cloud** (Postgres + Auth + Storage + server functions)
- Connect **Telegram** via the Lovable connector (one bot, per-company group IDs)
- Email/password + Google auth
- Design: clean operations dashboard — slate/indigo palette, Inter typography, dense data tables, status pills, map/heatmap accents

## Database Schema
- `profiles` — user info linked to `auth.users`
- `user_roles` (`admin`, `hr`, `staff`) — separate table, `has_role()` SECURITY DEFINER
- `companies` — tenant
- `departments` — name, company_id
- `staff` — name, department_id, photo_url, employee_code, status
- `check_ins` — staff_id, timestamp, type (in/out), gps lat/lng, snapshot_url, status (on_time/late/absent)
- `telegram_settings` — company_id, hr_group_id, alert_group_id, prefs (real_time, daily_summary, monthly_report, absence_alerts)
- `reports` — month, type, file_url, generated_at
- `ai_insights` — type, payload (mock data seeded)
- Storage buckets: `snapshots` (private), `reports` (private)
- RLS scoped to company; admins/HR see all, staff see own

## Pages / Routes
- `/login`, `/signup`, `/_authenticated` layout with sidebar
- `/` Dashboard — KPIs, today's stats, recent activity feed
- `/live` Real-time monitoring — active staff, live check-ins feed, location map (Leaflet), heatmap, daily stats
- `/staff` Staff CRUD + departments
- `/check-in` Capture page — webcam snapshot, GPS, posts check-in (also triggers Telegram alert)
- `/reports` — list, download PDF/Excel, manual "generate now" button
- `/insights` AI Insights — punctuality, trends, dept performance, anomaly cards, attendance score (mock data)
- `/settings/telegram` — connect bot status, group IDs, notification toggles

## Server Functions
- `recordCheckIn` — insert check-in, upload snapshot, send Telegram message with name/dept/time/GPS link/photo/status
- `sendDailySummary`, `sendMonthlyReport` — manual trigger buttons (cron wiring noted as follow-up)
- `generateMonthlyReport` — builds PDF (pdf-lib) + XLSX (exceljs), uploads to storage, optionally posts to Telegram
- `sendAbsenceAlert`, `testTelegram`
- All Telegram calls go through `connector-gateway.lovable.dev/telegram/*`

## Telegram Notification Format
```
🟢 Check-in: {name}
🏢 {department}
🕒 {timestamp}
📍 {lat},{lng}  (Maps link)
✅ {status}
```
Snapshot sent as photo with caption.

## AI Insights (placeholder UI)
Cards backed by deterministic mock generators over real check-in data: punctuality score, weekly trend chart, top/bottom departments, anomaly list (late streaks, GPS outliers), staff ranking leaderboard.

## Real-time Monitoring
- Supabase realtime subscription on `check_ins` for live feed
- Leaflet map (free OSM tiles) with markers + heatmap layer
- Auto-refreshing KPI tiles

## Out of Scope (this pass)
- Real face recognition / liveness detection
- Production cron scheduling (buttons trigger manually; pg_cron noted for later)
- True per-user OAuth Telegram (single workspace bot only)
- Real ML for AI insights (placeholder logic only)

## Build Order
1. Enable Cloud + Telegram connector
2. Migrations (tables, RLS, buckets, role helper, seed roles)
3. Design system + auth pages + sidebar layout
4. Staff/departments CRUD
5. Check-in capture + Telegram send
6. Live monitoring dashboard
7. Reports (PDF/XLSX generation + Telegram delivery)
8. AI Insights page
9. Telegram settings page
