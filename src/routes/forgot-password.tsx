import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Activity, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/forgot-password")({ component: ForgotPasswordPage });

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    
    // Supabase auth reset password
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
    });
    
    setBusy(false);
    
    if (error) {
      return toast.error(error.message);
    }
    
    setSuccess(true);
    toast.success("Password reset instructions sent");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-[24px] border border-border/50 bg-card p-8 shadow-xl shadow-black/5 relative overflow-hidden">
        
        <Link to="/login" className="absolute top-6 left-6 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 text-xs font-semibold">
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>

        <div className="mt-8 mb-6 flex flex-col items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-center mt-2">Reset Password</h1>
          
          {!success ? (
            <p className="text-sm text-muted-foreground text-center max-w-xs">
              Enter the email address associated with your account, and we'll send you a secure link to reset your password.
            </p>
          ) : (
            <div className="bg-success/10 text-success border border-success/20 rounded-xl p-4 text-sm text-center mt-2 font-medium">
              Check your email for a link to reset your password. If it doesn't appear within a few minutes, check your spam folder.
            </div>
          )}
        </div>
        
        {!success && (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Email Address</label>
              <input 
                type="email" 
                required 
                placeholder="name@company.com"
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" 
              />
            </div>
            
            <button 
              disabled={busy || !email} 
              className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 mt-2"
            >
              {busy ? "Sending Instructions…" : "Send Reset Link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
