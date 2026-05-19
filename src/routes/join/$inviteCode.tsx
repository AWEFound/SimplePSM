import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Activity, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/join/$inviteCode")({ component: JoinPage });

function JoinPage() {
  const { inviteCode } = Route.useParams();
  const nav = useNavigate();
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verify the company exists
    const checkCompany = async () => {
      const { data, error } = await supabase.from("companies").select("name").eq("id", inviteCode).maybeSingle();
      if (error || !data) {
        toast.error("Invalid or expired invite link");
        nav({ to: "/login" });
      } else {
        setCompanyName(data.name);
      }
      setLoading(false);
    };
    checkCompany();
  }, [inviteCode, nav]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { full_name: fullName },
      },
    });
    
    if (error) { setBusy(false); return toast.error(error.message); }
    if (!data.session) { setBusy(false); return toast.success("Check your email to confirm, then sign in."); }

    // Join company securely via RPC
    const { error: rpcError } = await supabase.rpc("join_company", {
      invite_company_id: inviteCode,
      full_name: fullName,
    });
    
    setBusy(false);
    if (rpcError) return toast.error("Failed to join: " + rpcError.message);
    toast.success("Successfully joined the organization!");
    nav({ to: "/dashboard" });
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    // Store invite code so the dashboard can pick it up when Google redirects back
    localStorage.setItem("simplepsm_invite", inviteCode);
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    
    if (error) {
      setBusy(false);
      localStorage.removeItem("simplepsm_invite");
      toast.error(error.message);
    }
  };

  if (loading) return <div className="grid min-h-screen place-items-center text-sm">Verifying invite...</div>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-[24px] border border-border/50 bg-card p-8 shadow-xl shadow-black/5">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">SimplePSM</span>
        </div>
        
        <div className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success mb-4">
          <ShieldCheck className="h-3.5 w-3.5" /> Secure Invite
        </div>
        
        <h1 className="text-2xl font-bold tracking-tight">Join {companyName}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">You have been invited to join this organization's attendance portal.</p>

        {/* Google OAuth Button */}
        <button
          onClick={handleGoogleSignIn}
          disabled={busy}
          type="button"
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-border/60 bg-card py-2.5 text-sm font-semibold hover:bg-muted/50 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
        >
          <svg className="h-4 w-4" aria-hidden="true" focusable="false" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
            <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
          </svg>
          Join with Google
        </button>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border/50" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">Or create manually</span>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Your name</label>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Work email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" />
          </div>
          <button disabled={busy} type="submit" className="mt-2 w-full flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50">
            {busy ? "Creating account..." : "Join Organization"}
          </button>
        </form>
      </div>
    </div>
  );
}
