
# SimplePSM — Staff Attendance & Telegram Alerts

A multi-tenant staff attendance management system with AI-powered identity verification, real-time Telegram notifications, GPS location tracking, automated reporting, and role-based dashboards.

## Tech Stack

- **Framework**: TanStack Start (React + SSR) with TanStack Router
- **Styling**: Tailwind CSS — slate/indigo palette, Inter typography, glassmorphism cards, rounded-[24px] design language
- **Backend**: Supabase (Postgres + Auth + Storage + Realtime)
- **Auth**: Email/password authentication with workspace-based onboarding
- **Notifications**: Telegram Bot API (server-side via `createServerFn`)
- **Maps**: OpenStreetMap (embedded iframe + Nominatim reverse geocoding)
- **Build Tool**: Vite (dev server on `localhost:8080`)

## Database Schema

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `profiles` | User info linked to `auth.users` | `id`, `company_id`, `full_name`, `email`, `avatar_url` |
| `user_roles` | Role assignments | `user_id`, `role` (enum: `super_admin`, `admin`, `hr`, `staff`), `company_id` |
| `companies` | Tenant/workspace | `id`, `name`, `created_at` |
| `departments` | Org departments | `id`, `company_id`, `name` |
| `staff` | Employee records | `id`, `company_id`, `department_id`, `user_id`, `full_name`, `employee_code`, `email`, `phone`, `photo_url`, `status` |
| `check_ins` | Attendance records | `id`, `company_id`, `staff_id`, `type` (in/out), `status` (on_time/late/absent/early), `gps_lat`, `gps_lng`, `snapshot_url`, `match_confidence`, `verification_status` |
| `telegram_settings` | Per-company Telegram config | `company_id` (PK), `hr_group_id`, `alert_group_id`, `notify_realtime`, `notify_daily_summary`, `notify_monthly_report`, `notify_absences`, `updated_at` |
| `reports` | Generated reports | `id`, `company_id`, `kind`, `period`, `pdf_url`, `xlsx_url`, `generated_at` |
| `tasks` | Staff personal to-do items | `id`, `company_id`, `staff_id`, `title`, `description`, `status`, `due_date` |

### Security

- **RLS** enabled on all tables, scoped by `company_id`
- `has_role(uuid, app_role)` — SECURITY DEFINER helper function
- `current_company_id()` — returns company_id from profiles for the authenticated user
- Admins manage company-level data; HR views attendance; Staff see own records
- Super admins have cross-company read access and dedicated management policies
- Storage bucket: `snapshots` (private) — stores selfie captures, reference photos, and avatars

## Authentication & Onboarding Flow

1. User signs up via `/signup` or signs in via `/login`
2. `AuthProvider` in `src/lib/auth.tsx` fetches profile + roles from Supabase
3. `_authenticated.tsx` layout checks if user has a `company_id`:
   - **If no company**: Shows onboarding flow (create or join workspace)
   - **If has company**: Renders the sidebar layout + child routes
4. Join links: `/join/:companyId` allows users to auto-join an existing workspace

## Pages / Routes

### Public Routes
| Route | Component | Description |
|-------|-----------|-------------|
| `/login` | Login page | Email/password sign-in |
| `/signup` | Signup page | New account registration |
| `/join/:id` | Join workspace | Auto-join via invite link |

### Authenticated Routes (sidebar layout)
| Route | Component | Description |
|-------|-----------|-------------|
| `/dashboard` | Role-based dashboard | 4 distinct views: Super Admin, Admin, HR, Staff |
| `/check-in` | Check-in page | Selfie capture + GPS location + staff selection + Telegram alert |
| `/live` | Real-time monitoring | Live check-in feed with Supabase realtime subscription |
| `/staff` | Staff directory | CRUD for staff members + departments + invite links |
| `/reports` | Reports | List, download PDF/Excel, manual generation |
| `/insights` | AI Insights | Punctuality trends, dept performance, anomaly cards (mock data) |
| `/hr-reviews` | HR Identity Reviews | Review AI-flagged check-ins with side-by-side photo comparison |
| `/profile` | My Profile | Edit name/phone, upload avatar photo, AI face-matching reference anchor |
| `/settings/telegram` | Telegram settings | Group IDs, notification toggles, test connection, inline guide |

## Role-Based Dashboards

### Super Admin Dashboard
- Global KPIs: total organizations, global staff count, global check-ins today
- Active organizations table with workspace IDs and provisioned dates

### Organization Admin Dashboard
- Staff KPIs: total staff, checked in today, late arrivals, absent today
- Suspicious check-in alert banner with link to HR reviews
- Live activity feed (recent check-ins with status pills)
- AI Insights card (punctuality %, verification audit status)
- Quick links to Staff management and Telegram setup

### HR Dashboard
- Check-in KPIs: total checked in, late check-ins, pending AI reviews
- Identity review queue alert banner
- Live check-in monitor feed
- Punctuality insights and on-time rate
- Link to generate attendance reports

### Staff Dashboard
- Personal KPIs: pending tasks, completed tasks, recent check-in count
- Daily task to-do list (create, toggle, delete tasks)
- Personal check-in history (last 10 entries)
- Quick check-in/out button

## Check-in System

### Selfie Capture (`SelfieCapture.tsx`)
- Robust camera initialization with hardware release delays
- `mountedRef` prevents state updates after unmount
- Video readiness polling (250ms intervals) to prevent blank camera display
- `streamRef` for proper cleanup on unmount/retake
- Promise-based `play()` with retry fallback
- "Starting camera…" loading spinner during initialization
- Face oval guide overlay + corner vignette markers
- 3-second countdown timer before capture
- Flash effect on capture
- Mirror (scale-x-[-1]) preview for natural selfie experience

### GPS Location
- Browser geolocation API with loading/error states
- **Reverse geocoding** via OpenStreetMap Nominatim API — converts lat/lng to human-readable address
- **Embedded OpenStreetMap** iframe showing pin at exact check-in location
- Coordinates displayed in monospace font (6 decimal places)

### AI Identity Matching (Mock)
- Generates random match confidence score (biased toward high scores)
- Scores ≥ 96% → `verified` status
- Scores < 96% → `pending_review` status (flagged for HR review)
- `hr-reviews` page shows side-by-side comparison of registered photo vs live capture

## Profile System

### User Profile Page (`/profile`)
- **Avatar upload**: Click profile circle → file picker → uploads to `snapshots/avatars/` → stores signed URL in `profiles.avatar_url`
- **Profile editing**: Full name, phone number
- **AI Face-Matching Anchor**: Separate reference photo for biometric check-in verification
  - Webcam capture or file upload
  - Simulated scanning animation with step-by-step progress messages
  - Uploaded to `snapshots/reference/` → stored as `staff.photo_url`
- Avatar displayed in sidebar user section with fallback to User icon

## Telegram Integration

### Configuration (`/settings/telegram`)
- Group ID fields for real-time alerts and HR summaries
- **Help tooltips** with step-by-step guide on getting group IDs (using `@ShowJsonBot`)
- Notification preference toggles: real-time alerts, daily summary, monthly report, absence alerts
- Test connection button (paper airplane icon) per group
- Info banner with bot setup instructions

### Server Functions (`telegram.functions.ts`)
| Function | Trigger | Description |
|----------|---------|-------------|
| `sendTelegramTest` | Manual (settings page) | Sends test message to verify bot connection |
| `sendCheckInAlert` | After check-in submission | Sends formatted check-in notification with photo, GPS link, status |
| `sendDailySummary` | Manual trigger | Posts daily attendance summary (checked in, late, absent counts) |

### Telegram Message Format
```
🟢 Check-in: {name}
🏢 {department}
🕒 {timestamp}
📍 {Google Maps link}
✅ {status} / 🚨 PENDING REVIEW ({confidence}%)
```
- Selfie snapshot sent as photo with caption
- Auto-handles group → supergroup migrations (retries with `migrate_to_chat_id`)

### RLS Policies for Telegram Settings
- `admins manage telegram settings` — company-scoped write for `admin` role
- `super admin manage telegram settings` — write access for `super_admin` role
- `company members view telegram settings` — read access for all company members
- `super admin view all telegram settings` — cross-company read for super admins

## UI Components

### Design System
- `PageHeader` — page title + subtitle with gradient text
- `StatCard` — KPI card with icon, value, label, and color tone
- `StatusPill` — colored badge for check-in type/status
- Radix UI primitives: Tooltip, Dialog, Select, etc.
- Lucide React icons throughout

### Sidebar Navigation (`_authenticated.tsx`)
- Role-filtered menu items (different links for admin vs staff)
- User avatar + name in sidebar footer
- Sign-out button
- Responsive design with collapsible sidebar

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `TELEGRAM_API_KEY` | Telegram Bot API token (server-side only) |

## Known Issues & Fixes Applied

1. **Blank Telegram dashboard** → Fixed by adding loading state and graceful error handling in `TelegramSettings` component
2. **Save settings infinite loading** → Fixed RLS policy (added `super_admin` write access) + wrapped save in `try/finally`
3. **Blank camera display** → Rewrote `SelfieCapture` with hardware release delays, readiness polling, and proper stream cleanup
4. **Telegram group migration error** → Added auto-retry with `migrate_to_chat_id` in the `tg()` helper function
5. **Empty staff dropdown on check-in** → Expected behavior when no staff members have been added to the workspace yet

## Out of Scope (Future Work)

- Real face recognition / liveness detection (currently mock scores)
- Production cron scheduling for daily/monthly reports (manual trigger only)
- True per-user OAuth Telegram (single workspace bot only)
- Real ML for AI insights (placeholder/mock logic only)
- Leaflet map with heatmap layer on `/live` page
- PDF/XLSX report generation (pdf-lib + exceljs)
- Push notifications / PWA support

## Build Order (Completed)

1. ✅ Cloud setup + Supabase project + Telegram bot
2. ✅ Database migrations (tables, RLS, buckets, role helpers, seed roles)
3. ✅ Design system + auth pages + sidebar layout
4. ✅ Staff/departments CRUD + invite links
5. ✅ Check-in capture + GPS + selfie + Telegram send
6. ✅ Live monitoring dashboard
7. ✅ Role-based dashboards (Super Admin, Admin, HR, Staff)
8. ✅ AI Identity Review page (HR reviews)
9. ✅ Profile page with avatar upload + AI face-matching anchor
10. ✅ Telegram settings page with tooltips + test connection
11. ✅ Reports page
12. ✅ AI Insights page
13. ✅ Location display with reverse geocoding + embedded map
