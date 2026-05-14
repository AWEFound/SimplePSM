import { createFileRoute, Link, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import {
  LayoutDashboard, Users, Camera, Activity, FileBarChart, Sparkles, Send, LogOut,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated")({ component: AuthLayout });

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/live", label: "Live monitor", icon: Activity },
  { to: "/check-in", label: "Check-in", icon: Camera },
  { to: "/staff", label: "Staff", icon: Users },
  { to: "/reports", label: "Reports", icon: FileBarChart },
  { to: "/insights", label: "AI insights", icon: Sparkles },
  { to: "/settings/telegram", label: "Telegram", icon: Send },
] as const;

function AuthLayout() {
  const { session, loading, profile, signOut } = useAuth();
  const nav2 = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (!loading && !session) nav2({ to: "/login" });
  }, [loading, session, nav2]);

  if (loading || !session) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading…</div>;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-60 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 px-6 py-5">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground"><Activity className="h-5 w-5" /></div>
          <span className="font-semibold">Pulse</span>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((n) => {
            const active = loc.pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${active ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50"}`}>
                <n.icon className="h-4 w-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="px-3 py-2 text-xs text-sidebar-foreground/60">Signed in</div>
          <div className="px-3 text-sm font-medium truncate">{profile?.full_name ?? profile?.email}</div>
          <button onClick={() => signOut().then(() => nav2({ to: "/login" }))} className="mt-2 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent/50">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
