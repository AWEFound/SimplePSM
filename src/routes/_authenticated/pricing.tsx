import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Check, ShieldCheck, Sparkle, Sparkles, Building, CreditCard, CheckCircle2, AlertCircle, RefreshCw, Mail } from "lucide-react";

export const Route = createFileRoute("/_authenticated/pricing")({
  component: PricingPage,
});

function PricingPage() {
  const { profile, roles } = useAuth();
  const isAdmin = roles.includes("admin") || roles.includes("super_admin");
  const isHR = roles.includes("hr");

  if (!isAdmin && !isHR) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4 animate-bounce" />
        <h2 className="text-xl font-bold text-foreground">Access Denied</h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm">
          Plans and billing information are only available to company administrators and HR personnel.
        </p>
      </div>
    );
  }
  
  const [currentPlan, setCurrentPlan] = useState<string>("free");
  const [currentCycle, setCurrentCycle] = useState<string>("monthly");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{ id: string; name: string; price: number } | null>(null);

  // Enterprise Custom Modal State
  const [showEnterpriseModal, setShowEnterpriseModal] = useState(false);
  const [enterpriseForm, setEnterpriseForm] = useState({
    orgName: "",
    capacity: "500",
    customDomain: true,
    customBranding: true,
    payroll: true,
    notes: "",
    email: profile?.email ?? "",
  });
  const [submittingEnterprise, setSubmittingEnterprise] = useState(false);

  // Card details mock
  const [cardForm, setCardForm] = useState({
    number: "4242 •••• •••• 4242",
    expiry: "12/28",
    cvc: "123",
    name: profile?.full_name ?? "",
  });

  const loadCompanySubscription = async () => {
    if (!profile?.company_id) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("companies")
        .select("plan, billing_cycle")
        .eq("id", profile.company_id as string)
        .single();
      
      if (error) throw error;
      if (data) {
        setCurrentPlan(data.plan || "free");
        setCurrentCycle(data.billing_cycle || "monthly");
        // Preset billing cycle toggle to match company's current active cycle
        setBillingCycle((data.billing_cycle as "monthly" | "yearly") || "monthly");
      }
    } catch (err) {
      console.error("Failed to load subscription details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanySubscription();
  }, [profile?.company_id]);

  useEffect(() => {
    if (profile?.email) {
      setEnterpriseForm((prev) => ({ ...prev, email: profile.email ?? "" }));
    }
  }, [profile?.email]);

  const handleCheckoutOpen = (planId: string, planName: string, price: number | string) => {
    if (!isAdmin) {
      return toast.error("Only company administrators can manage subscription tiers.");
    }
    if (planId === "enterprise") {
      setShowEnterpriseModal(true);
      return;
    }
    setSelectedPlan({ id: planId, name: planName, price: Number(price) });
    setShowCheckout(true);
  };

  const handleProcessUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.company_id || !selectedPlan) return;
    
    try {
      setUpdating(true);
      
      // Simulate API Gateway payment processing delay
      await new Promise((resolve) => setTimeout(resolve, 1800));

      const { error } = await supabase
        .from("companies")
        .update({
          plan: selectedPlan.id,
          billing_cycle: billingCycle,
          subscription_status: "active",
        })
        .eq("id", profile.company_id as string);

      if (error) throw error;

      toast.success(`Successfully subscribed to SimplePSM ${selectedPlan.name}!`);
      setCurrentPlan(selectedPlan.id);
      setCurrentCycle(billingCycle);
      setShowCheckout(false);
      setSelectedPlan(null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleProcessEnterpriseRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingEnterprise(true);
      
      // Simulate API ticketing submission delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      toast.success("Enterprise support ticket successfully created!");
      setShowEnterpriseModal(false);
      
      // Trigger additional UI response with detailed feedback
      alert(`Thank you! Your custom Enterprise request has been logged. \n\nOur system architects will review the configuration request for custom domain hosting, payroll integrations, and a capacity of ${enterpriseForm.capacity} employees. We will reach out to you at ${enterpriseForm.email} shortly.`);
    } catch (err) {
      toast.error("Failed to submit support request. Please try again.");
    } finally {
      setSubmittingEnterprise(false);
    }
  };

  const handleDowngrade = async (planId: string, planName: string) => {
    if (!isAdmin) {
      return toast.error("Only company administrators can manage subscription tiers.");
    }
    if (!profile?.company_id) return;
    if (!confirm(`Are you sure you want to change your subscription to the Free tier? Some premium history and staff limits will apply immediately.`)) {
      return;
    }
    
    try {
      setUpdating(true);
      const { error } = await supabase
        .from("companies")
        .update({
          plan: planId,
          billing_cycle: "monthly",
          subscription_status: "active",
        })
        .eq("id", profile.company_id as string);

      if (error) throw error;

      toast.success(`Successfully changed plan to ${planName}.`);
      setCurrentPlan(planId);
      setCurrentCycle("monthly");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const plans = [
    {
      id: "free",
      name: "Free Starter",
      monthlyPrice: 0,
      yearlyPrice: 0,
      description: "For small teams and businesses setting up digital check-ins.",
      badge: "Self-Managed",
      color: "from-slate-500 to-slate-700",
      bgGradient: "bg-slate-500/5 hover:bg-slate-500/10",
      accent: "text-slate-500 bg-slate-500/10 border-slate-500/20",
      buttonText: "Current Plan",
      features: [
        "Up to 10 staff members",
        "14-day logs and attendance history",
        "Standard check-ins with selfie photos",
        "Geocoding & GPS maps location tracking",
        "Real-time Telegram notifications",
        "Consolidated daily work activities",
        "Standard HR reports & AI insights",
      ],
    },
    {
      id: "premium",
      name: "Corporate Premium",
      monthlyPrice: 15,
      yearlyPrice: 12,
      description: "For scaling workspaces requiring extended logs and automated operations.",
      badge: "Popular Tiers",
      color: "from-indigo-500 to-purple-600",
      bgGradient: "bg-indigo-500/5 hover:bg-indigo-500/10 border-indigo-500/30",
      accent: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
      buttonText: "Upgrade to Premium",
      features: [
        "Up to 50 staff members",
        "90-day logs and activity history",
        "Live attendance map monitor access",
        "Automated weekly performance reviews",
        "Multi-format XLSX timesheet exports",
        "Detailed productivity dashboards",
        "AI Selfie identity reviews and matching scores",
      ],
    },
    {
      id: "advance",
      name: "Advanced Plan",
      monthlyPrice: 30,
      yearlyPrice: 24,
      description: "Full-scale corporate automation with executive reporting and priority queues.",
      badge: "Highest Power",
      color: "from-amber-500 to-orange-600",
      bgGradient: "bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/30",
      accent: "text-amber-500 bg-amber-500/10 border-amber-500/20",
      buttonText: "Upgrade to Advanced",
      features: [
        "Up to 200 staff members",
        "Unlimited history logs retention",
        "Face Match verification tolerance controls",
        "Interactive executive AI efficiency audits",
        "Priority 24/7 account support line",
        "Dedicated account administration manager",
        "Guaranteed 99.9% system uptime SLA",
      ],
    },
    {
      id: "enterprise",
      name: "Enterprise",
      monthlyPrice: "Custom",
      yearlyPrice: "Custom",
      description: "Customized corporate solutions tailored specifically to fit your organization.",
      badge: "Bespoke Fit",
      color: "from-rose-500 to-pink-600",
      bgGradient: "bg-rose-500/5 hover:bg-rose-500/10 border-rose-500/30",
      accent: "text-rose-500 bg-rose-500/10 border-rose-500/20",
      buttonText: "Contact Support",
      features: [
        "Unlimited staff members",
        "Bespoke domain name & custom hosting",
        "Custom enterprise corporate branding",
        "End-to-end payroll system integration",
        "Bespoke security & network configurations",
        "Dedicated account team & success engineer",
        "Custom service level agreements (SLAs)",
      ],
    },
  ];

  return (
    <>
      <PageHeader title="Plans & Billing" subtitle="Choose the perfect subscription tier for your organization's workforce operations" />
      
      <div className="p-8 space-y-10 max-w-7xl mx-auto">
        {/* Active Plan Overview Card */}
        {profile?.company_id && (
          <div className="relative overflow-hidden rounded-[24px] border border-border bg-gradient-to-br from-card to-muted/20 p-6 md:p-8 shadow-xl">
            <div className="absolute right-0 top-0 h-40 w-45 bg-primary/5 rounded-full blur-3xl" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-primary" />
                  <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Active Subscription</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                  Your team is on{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/80 capitalize">
                    {currentPlan === "free" ? "Free Starter" : currentPlan === "premium" ? "Corporate Premium" : currentPlan === "advance" ? "Advanced Plan" : "Enterprise"}
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground max-w-2xl">
                  {currentPlan === "free" && "Enjoy standard GPS check-ins and logs for up to 10 staff members. Upgrade anytime to extend capacities."}
                  {currentPlan === "premium" && "Accessing corporate premium maps, weekly sheets, and expanded history for up to 50 active employees."}
                  {currentPlan === "advance" && "Operating with Advanced Plan credentials for up to 200 staff members, face matching metrics, and unlimited logs."}
                  {currentPlan === "enterprise" && "Enterprise credentials unlocked. Operating with unlimited staff members, payroll integrations, and custom branding."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-2xl bg-card border border-border px-4 py-3 text-center shrink-0">
                  <div className="text-xs text-muted-foreground font-semibold">Active Plan</div>
                  <div className="text-lg font-bold capitalize mt-0.5 text-foreground">
                    {currentPlan === "free" ? "Free" : currentPlan === "premium" ? "Premium" : currentPlan === "advance" ? "Advanced" : "Enterprise"}
                  </div>
                </div>
                <div className="rounded-2xl bg-card border border-border px-4 py-3 text-center shrink-0">
                  <div className="text-xs text-muted-foreground font-semibold">Billing Cycle</div>
                  <div className="text-lg font-bold capitalize mt-0.5 text-foreground">
                    {currentPlan === "free" || currentPlan === "enterprise" ? "—" : currentCycle === "yearly" ? "Yearly (Discounted)" : "Monthly"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pricing Segment Controls */}
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="flex items-center gap-3 p-1.5 bg-muted/40 border border-border/30 rounded-full w-full max-w-[340px]">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`flex-1 rounded-full py-2.5 text-xs font-bold transition-all ${
                billingCycle === "monthly"
                  ? "bg-background text-foreground shadow-md border border-border/20"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Billed Monthly
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={`flex-1 rounded-full py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                billingCycle === "yearly"
                  ? "bg-background text-foreground shadow-md border border-border/20"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Billed Yearly
              <span className="inline-flex rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-extrabold text-emerald-500 border border-emerald-500/20 shrink-0">
                -20%
              </span>
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            {billingCycle === "yearly" ? "🎉 Save 20% by subscribing to a one-year commitment!" : "Pay as you go with our zero-risk monthly subscription tiers."}
          </p>
        </div>

        {/* Plans Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => {
            const isActive = currentPlan === p.id;
            const isDowngrade = p.id === "free" && currentPlan !== "free";
            const price = billingCycle === "yearly" ? p.yearlyPrice : p.monthlyPrice;
            const saving = typeof price === "number" && typeof p.monthlyPrice === "number" && typeof p.yearlyPrice === "number" ? p.monthlyPrice - p.yearlyPrice : 0;
            
            return (
              <div
                key={p.id}
                className={`relative rounded-[32px] border p-6 md:p-8 flex flex-col justify-between transition-all duration-300 shadow-lg ${p.bgGradient} ${
                  isActive 
                    ? "border-primary ring-2 ring-primary/20 scale-[1.02] shadow-primary/5 bg-card" 
                    : "border-border/50 bg-card hover:-translate-y-1 hover:shadow-xl"
                }`}
              >
                {/* Popular Badge */}
                {p.id === "premium" && (
                  <div className="absolute top-0 right-8 -translate-y-1/2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-3.5 py-1 text-[10px] font-black tracking-wider uppercase text-white shadow-md">
                    Most Popular
                  </div>
                )}
                
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase border ${p.accent}`}>
                      {p.badge}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-primary">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active Tier
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-bold tracking-tight text-foreground">{p.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1 min-h-[32px] leading-relaxed">{p.description}</p>
                  
                  {/* Pricing Display */}
                  <div className="my-6 flex items-baseline gap-1">
                    {p.id === "enterprise" ? (
                      <span className="text-4xl font-extrabold tracking-tight">Custom</span>
                    ) : (
                      <>
                        <span className="text-4xl font-extrabold tracking-tight">${price}</span>
                        <span className="text-sm font-semibold text-muted-foreground">/ month</span>
                      </>
                    )}
                    {billingCycle === "yearly" && p.id !== "free" && p.id !== "enterprise" && (
                      <span className="text-[10px] text-emerald-500 font-bold block ml-2">
                        (Billed ${Number(price) * 12}/yr, save ${saving * 12}/yr)
                      </span>
                    )}
                  </div>

                  {/* Divider */}
                  <div className="h-px bg-border/40 my-6" />

                  {/* Features List */}
                  <ul className="space-y-3.5 text-xs text-muted-foreground">
                    {p.features.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="leading-tight">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  {isActive ? (
                    <button
                      disabled
                      className="w-full rounded-full border border-border/80 bg-muted/40 py-3 text-xs font-bold text-muted-foreground cursor-not-allowed"
                    >
                      Active Tier
                    </button>
                  ) : isDowngrade ? (
                    <button
                      onClick={() => handleDowngrade(p.id, p.name)}
                      className="w-full rounded-full border border-border bg-card py-3 text-xs font-bold text-foreground hover:bg-muted/50 transition-colors"
                    >
                      Downgrade to Free
                    </button>
                  ) : (
                    <button
                      onClick={() => handleCheckoutOpen(p.id, p.name, price)}
                      className={`w-full rounded-full py-3 text-xs font-bold text-white bg-gradient-to-r ${p.color} hover:opacity-95 shadow-md transition-all active:scale-[0.98]`}
                    >
                      {p.buttonText}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Credit Card Modal for mock payment checkout */}
      {showCheckout && selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-border/60 bg-card p-6 md:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold tracking-tight mb-2 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" /> Subscription Checkout
            </h3>
            <p className="text-xs text-muted-foreground mb-6">
              Complete your checkout to upgrade to <span className="font-semibold text-foreground capitalize">{selectedPlan.name}</span>.
            </p>

            {/* Price Overview */}
            <div className="rounded-2xl bg-muted/30 border border-border/50 p-4 mb-6 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Selected Tier</div>
                <div className="text-sm font-bold text-foreground capitalize mt-0.5">{selectedPlan.name}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-muted-foreground">Due Now</div>
                <div className="text-lg font-extrabold text-primary mt-0.5">
                  ${billingCycle === "yearly" ? selectedPlan.price * 12 : selectedPlan.price}
                  <span className="text-xs font-medium text-muted-foreground">/{billingCycle === "yearly" ? "yr" : "mo"}</span>
                </div>
              </div>
            </div>

            {/* Card Form */}
            <form onSubmit={handleProcessUpgrade} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Cardholder Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. John Doe"
                  value={cardForm.name}
                  onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Card Number</label>
                <div className="relative">
                  <input
                    required
                    type="text"
                    placeholder="4242 •••• •••• 4242"
                    value={cardForm.number}
                    onChange={(e) => setCardForm({ ...cardForm, number: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background pl-11 pr-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors font-mono"
                  />
                  <CreditCard className="absolute left-4 top-[15px] h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Expiration</label>
                  <input
                    required
                    type="text"
                    placeholder="MM/YY"
                    value={cardForm.expiry}
                    onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">CVC Code</label>
                  <input
                    required
                    type="text"
                    maxLength={4}
                    placeholder="123"
                    value={cardForm.cvc}
                    onChange={(e) => setCardForm({ ...cardForm, cvc: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCheckout(false)}
                  className="flex-1 rounded-full border border-border py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {updating ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Processing…
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" /> Pay & Upgrade
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enterprise Contact Support Modal */}
      {showEnterpriseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-border/60 bg-card p-6 md:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold tracking-tight mb-2 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-rose-500" /> Enterprise Bespoke Configuration
            </h3>
            <p className="text-xs text-muted-foreground mb-6">
              Configure additional enterprise features to fit your organization. Pricing will be calculated and discussed after submission.
            </p>

            <form onSubmit={handleProcessEnterpriseRequest} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Contact Email Address</label>
                <div className="relative">
                  <input
                    required
                    type="email"
                    placeholder="name@company.com"
                    value={enterpriseForm.email}
                    onChange={(e) => setEnterpriseForm({ ...enterpriseForm, email: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background pl-11 pr-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                  />
                  <Mail className="absolute left-4 top-[17px] h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Desired Staff Capacity</label>
                <select
                  value={enterpriseForm.capacity}
                  onChange={(e) => setEnterpriseForm({ ...enterpriseForm, capacity: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors cursor-pointer"
                >
                  <option value="500">Up to 500 Staff Members</option>
                  <option value="1000">Up to 1,000 Staff Members</option>
                  <option value="5000">Up to 5,000 Staff Members</option>
                  <option value="unlimited">Unlimited / Scale-to-Fit</option>
                </select>
              </div>

              <div className="bg-muted/30 border border-border/50 rounded-2xl p-4 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Select Custom Benefits Needed</span>
                
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enterpriseForm.customDomain}
                    onChange={(e) => setEnterpriseForm({ ...enterpriseForm, customDomain: e.target.checked })}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                  />
                  <div className="text-xs">
                    <span className="font-semibold block text-foreground">Customized Domain & Private Hosting</span>
                    <span className="text-[10px] text-muted-foreground">Run SimplePSM on your own custom subdomain (e.g. attendance.yourcompany.com).</span>
                  </div>
                </label>

                <div className="h-px bg-border/40" />

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enterpriseForm.customBranding}
                    onChange={(e) => setEnterpriseForm({ ...enterpriseForm, customBranding: e.target.checked })}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                  />
                  <div className="text-xs">
                    <span className="font-semibold block text-foreground">Custom Corporate Branding</span>
                    <span className="text-[10px] text-muted-foreground">Upload company logos, custom styles, and remove standard branding.</span>
                  </div>
                </label>

                <div className="h-px bg-border/40" />

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enterpriseForm.payroll}
                    onChange={(e) => setEnterpriseForm({ ...enterpriseForm, payroll: e.target.checked })}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                  />
                  <div className="text-xs">
                    <span className="font-semibold block text-foreground">End-to-End Payroll Integration</span>
                    <span className="text-[10px] text-muted-foreground">Sync verified check-in attendance data directly into corporate payroll platforms.</span>
                  </div>
                </label>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Additional Notes / Special Request</label>
                <textarea
                  placeholder="Tell us about your system requirements, preferred integrations, or timeline..."
                  rows={3}
                  value={enterpriseForm.notes}
                  onChange={(e) => setEnterpriseForm({ ...enterpriseForm, notes: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors resize-none"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEnterpriseModal(false)}
                  className="flex-1 rounded-full border border-border py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEnterprise}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-pink-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-500/20 hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {submittingEnterprise ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Submitting…
                    </>
                  ) : (
                    <>
                      <Sparkle className="h-3.5 w-3.5 animate-pulse" /> Submit Request
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
