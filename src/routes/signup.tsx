import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

type SignupSearch = {
  ref?: string;
};

export const Route = createFileRoute("/signup")({ 
  component: SignupPage,
  validateSearch: (search: Record<string, unknown>): SignupSearch => {
    return {
      ref: search.ref as string | undefined,
    }
  }
});

function SignupPage() {
  const { ref } = Route.useSearch();
  const nav = useNavigate();
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState(ref || "");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { 
          full_name: fullName,
          referred_by_code: referralCode.trim() || null
        },
      },
    });
    if (error) { setBusy(false); return toast.error(error.message); }
    if (!data.session) { setBusy(false); return toast.success("Check your email to confirm, then sign in."); }

    // Create company + admin role + attach to profile selectively
    if (companyName.trim()) {
      const { error: rpcError } = await supabase.rpc("create_company_and_admin", {
        company_name: companyName.trim(),
        full_name: fullName,
      });
      if (rpcError) { setBusy(false); return toast.error(rpcError.message); }
    }
    
    setBusy(false);
    toast.success("Account ready");
    nav({ to: "/dashboard" });
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) {
      setBusy(false);
      toast.error(error.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-[24px] border border-border/50 bg-card p-8 shadow-xl shadow-black/5">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">SimplePSM</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Create your workspace</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Get started in seconds with social signup or email registration.</p>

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
          Continue with Google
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
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Company name <span className="text-[10px] text-muted-foreground/60">(Optional - Admins only)</span></label>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Leave blank if you are joining an existing company" className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Referral Code <span className="text-[10px] text-muted-foreground/60">(Optional)</span></label>
            <input value={referralCode} onChange={(e) => setReferralCode(e.target.value)} placeholder="If someone invited you, enter their code here" className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Work email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Password</label>
            <div className="relative mt-1">
              <input 
                type={showPassword ? "text" : "password"} 
                required 
                minLength={6} 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                className="w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors pr-10" 
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <button disabled={busy} className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50">{busy ? "Registering…" : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account? <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
