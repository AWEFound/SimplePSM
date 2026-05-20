import { createFileRoute, Link, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  LayoutDashboard, Users, Camera, Activity, FileBarChart, Sparkles, Send, LogOut, ShieldCheck, Plus, Sparkle, User, Menu, X, Settings, ClipboardList, BarChart3, Wallet
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/_authenticated")({ component: AuthLayout });

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/live", label: "Live monitor", icon: Activity },
  { to: "/check-in", label: "Check-in", icon: Camera },
  { to: "/activities", label: "Activity Log", icon: ClipboardList },
  { to: "/hr-activities", label: "Activity Reports", icon: BarChart3 },
  { to: "/hr-reviews", label: "Identity Reviews", icon: ShieldCheck },
  { to: "/staff", label: "Staff", icon: Users },
  { to: "/reports", label: "Reports", icon: FileBarChart },
  { to: "/insights", label: "AI insights", icon: Sparkles },
  { to: "/settings/telegram", label: "Settings", icon: Settings },
  { to: "/pricing", label: "Plans & Pricing", icon: Sparkle },
  { to: "/wallet", label: "Wallet & Referrals", icon: Wallet },
  { to: "/profile", label: "My Profile", icon: User },
] as const;

function AuthLayout() {
  const { session, loading, profile, signOut, roles, refresh } = useAuth();
  const nav2 = useNavigate();
  const loc = useLocation();
  const [companyName, setCompanyName] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Unified Onboarding State
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [onboardingMode, setOnboardingMode] = useState<"admin" | "staff">("staff");
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    if (!loading && !session) nav2({ to: "/login" });
  }, [loading, session, nav2]);

  // Load companies for the joining dropdown
  useEffect(() => {
    if (profile && !profile.company_id && session) {
      (async () => {
        try {
          const { data, error } = await supabase
            .from("companies")
            .select("id, name")
            .order("name");
          if (!error && data) {
            setCompanies(data);
            if (data.length > 0) {
              setSelectedCompanyId(data[0].id);
            }
          }
        } catch (err) {
          console.error("Failed to load companies:", err);
        }
      })();
    }
  }, [profile, session]);

  // Sync profile full name
  useEffect(() => {
    if (profile?.full_name) {
      setFullName(profile.full_name);
    }
  }, [profile]);

  if (loading || !session) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading…</div>;

  // Onboarding flow: If logged-in user has no company workspace (e.g. from Google Sign-In)
  const primaryRole = roles[0] || "staff";
  const pendingInvite = typeof window !== "undefined" ? localStorage.getItem("simplepsm_invite") : null;
  const [inviteCompanyName, setInviteCompanyName] = useState<string | null>(null);
  const [inviteProcessing, setInviteProcessing] = useState(!!pendingInvite);

  useEffect(() => {
    if (!profile || profile.company_id || primaryRole === "super_admin" || !pendingInvite) return;

    const processInvite = async () => {
      setInviteProcessing(true);
      // Fetch company name for display
      const { data: company } = await supabase
        .from("companies")
        .select("name")
        .eq("id", pendingInvite)
        .maybeSingle();
      
      if (company) setInviteCompanyName(company.name);

      const { error: rpcError } = await supabase.rpc("join_company", {
        invite_company_id: pendingInvite,
        full_name: profile.full_name || profile.email || "Staff Member",
      });

      if (rpcError) {
        toast.error("Failed to join organization: " + rpcError.message);
      } else {
        toast.success(`Welcome to ${company?.name ?? "the organization"}!`);
        await refresh();
      }
      localStorage.removeItem("simplepsm_invite");
      setInviteProcessing(false);
    };

    processInvite();
  }, [profile, pendingInvite]);

  if (profile && !profile.company_id && primaryRole !== "super_admin") {
    // Show a "Joining..." screen while the invite is being processed
    if (inviteProcessing || pendingInvite) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
          <div className="text-center space-y-4">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <h2 className="text-lg font-bold tracking-tight">Joining {inviteCompanyName ?? "organization"}…</h2>
            <p className="text-sm text-muted-foreground">Setting up your account. This will only take a moment.</p>
          </div>
        </div>
      );
    }

    const handleCreateCompany = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!companyName.trim()) return;
      setBusy(true);

      const { error: rpcError } = await supabase.rpc("create_company_and_admin", {
        company_name: companyName.trim(),
        full_name: fullName.trim() || profile.full_name || profile.email || "Admin User",
      });

      if (rpcError) {
        setBusy(false);
        return toast.error(rpcError.message);
      }

      await refresh();
      setBusy(false);
      toast.success("Welcome! Your workspace is fully set up.");
    };

    const handleJoinCompany = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedCompanyId) return toast.error("Please select an organization workspace to join.");
      setBusy(true);

      const { error: rpcError } = await supabase.rpc("join_company", {
        invite_company_id: selectedCompanyId,
        full_name: fullName.trim() || profile.full_name || profile.email || "Staff Member",
      });

      if (rpcError) {
        setBusy(false);
        return toast.error("Failed to join organization: " + rpcError.message);
      }

      await refresh();
      setBusy(false);
      toast.success("Welcome! You have successfully joined the organization workspace.");
    };

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 relative overflow-hidden">
        {/* Background gradient orbs */}
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-primary/10 blur-[100px]" />
        <div className="absolute -bottom-10 right-10 h-56 w-56 rounded-full bg-violet-500/10 blur-[80px]" />

        <div className="w-full max-w-md rounded-[24px] border border-border/50 bg-card p-8 shadow-xl shadow-black/5 relative z-10 animate-in fade-in zoom-in-95 duration-200">
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">SimplePSM</span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-4">
            <Sparkle className="h-3.5 w-3.5 text-primary" /> Workspace Access
          </span>

          <h1 className="text-2xl font-bold tracking-tight">Setup your account</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Join your employer's workspace or register a new company.</p>

          {/* Segmented Mode Selector Toggle */}
          <div className="flex gap-1.5 p-1 bg-muted/40 border border-border/30 rounded-2xl mt-5">
            <button
              type="button"
              onClick={() => setOnboardingMode("staff")}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                onboardingMode === "staff"
                  ? "bg-background text-primary shadow-sm border border-border/40"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Join Company (Staff)
            </button>
            <button
              type="button"
              onClick={() => setOnboardingMode("admin")}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                onboardingMode === "admin"
                  ? "bg-background text-primary shadow-sm border border-border/40"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              New Company (Admin)
            </button>
          </div>

          {onboardingMode === "staff" ? (
            <form onSubmit={handleJoinCompany} className="mt-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Your Full Name</label>
                <input 
                  required 
                  placeholder="e.g. John Doe" 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)} 
                  className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Select Organization</label>
                {companies.length === 0 ? (
                  <div className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs text-muted-foreground text-center">
                    No active organizations available.
                  </div>
                ) : (
                  <select
                    required
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors cursor-pointer text-foreground"
                  >
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <button 
                disabled={busy || companies.length === 0} 
                className="w-full flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 mt-2"
              >
                Join Organization Workspace
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateCompany} className="mt-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Your Full Name</label>
                <input 
                  required 
                  placeholder="e.g. John Doe" 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)} 
                  className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" 
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Company / Organization Name</label>
                <input 
                  required 
                  placeholder="e.g. Acme Corp" 
                  value={companyName} 
                  onChange={(e) => setCompanyName(e.target.value)} 
                  className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" 
                />
              </div>

              <button 
                disabled={busy} 
                className="w-full flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 mt-2"
              >
                <Plus className="h-4 w-4" /> Create Company Workspace
              </button>
            </form>
          )}

          <button
            onClick={() => signOut().then(() => nav2({ to: "/login" }))}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-border/60 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/20 transition-all"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>
    );
  }

  const filteredNav = (() => {
    const primaryRole = roles[0] || "staff";
    return nav.filter((n) => {
      if (primaryRole === "super_admin") {
        return n.to === "/dashboard" || n.to === "/profile";
      }
      if (primaryRole === "staff") {
        return n.to === "/dashboard" || n.to === "/check-in" || n.to === "/activities" || n.to === "/profile" || n.to === "/wallet";
      }
      if (primaryRole === "hr") {
        return n.to !== "/settings/telegram";
      }
      return true;
    });
  })();

  const SidebarContent = ({ onNavClick }: { onNavClick?: () => void }) => (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">SimplePSM</span>
        </div>
        <ThemeToggle />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-2">
        {filteredNav.map((n) => {
          const active = loc.pathname.startsWith(n.to);
          return (
            <Link
              key={n.to}
              to={n.to}
              onClick={onNavClick}
              className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-primary/10 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              <n.icon className={`h-[18px] w-[18px] ${active ? "text-primary" : ""}`} />
              {n.label}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-border/50 p-4">
        <div className="rounded-xl bg-muted/30 p-3 flex items-center gap-3">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="Avatar" className="h-10 w-10 rounded-full object-cover border border-border/50" />
          ) : (
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary border border-primary/20">
              <User className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Signed in as</div>
            <div className="text-sm font-semibold truncate text-foreground">{profile?.full_name ?? profile?.email}</div>
          </div>
        </div>
        <button
          onClick={() => signOut().then(() => nav2({ to: "/login" }))}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 flex-col border-r border-border/50 bg-sidebar md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between border-b border-border/50 bg-card/95 backdrop-blur-md px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-md shadow-primary/20">
            <Activity className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight">SimplePSM</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="grid h-10 w-10 place-items-center rounded-xl hover:bg-muted/50 transition-colors"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile slide-out overlay */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed top-0 left-0 bottom-0 z-50 w-72 flex flex-col bg-sidebar border-r border-border/50 shadow-2xl md:hidden animate-in slide-in-from-left duration-200">
            <SidebarContent onNavClick={() => setMobileOpen(false)} />
          </aside>
        </>
      )}

      <main className="flex-1 overflow-auto pt-14 md:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
