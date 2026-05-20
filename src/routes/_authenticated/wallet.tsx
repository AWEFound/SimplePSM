import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Wallet, Copy, ArrowUpRight, ArrowDownLeft, Building, Bitcoin, RefreshCw, Loader2, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/wallet")({ component: WalletPage });

type Transaction = {
  id: string;
  amount: number;
  type: string;
  status: string;
  created_at: string;
};

function WalletPage() {
  const { profile, roles } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [referralCode, setReferralCode] = useState<string>("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Withdrawal Modal State
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawMethod, setWithdrawMethod] = useState<"bank_account" | "crypto">("bank_account");
  const [bankDetails, setBankDetails] = useState({ accountName: "", accountNumber: "", bankName: "" });
  const [cryptoDetails, setCryptoDetails] = useState({ address: "", network: "TRC20" });
  const [submitting, setSubmitting] = useState(false);

  const isAdminOrHR = roles.includes("admin") || roles.includes("hr");

  useEffect(() => {
    if (!profile?.id) return;
    
    // Fetch Profile for Referral Code
    supabase.from("profiles").select("referral_code").eq("id", profile.id).single()
      .then(({ data }) => setReferralCode(data?.referral_code || ""));
      
    // Fetch Wallet Balance
    supabase.from("wallets").select("balance").eq("user_id", profile.id).single()
      .then(({ data }) => {
        if (data) setBalance(data.balance);
      });
      
    // Fetch Transactions
    supabase.from("wallet_transactions").select("*").eq("wallet_id", profile.id).order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => {
        if (data) setTransactions(data as Transaction[]);
        setLoading(false);
      });
  }, [profile?.id]);

  const handleCopyLink = () => {
    if (!referralCode) return;
    const link = `${window.location.origin}/signup?ref=${referralCode}`;
    navigator.clipboard.writeText(link);
    toast.success("Referral link copied to clipboard!");
  };

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmount);
    
    if (isNaN(amount) || amount <= 0) return toast.error("Enter a valid amount");
    if (amount > balance) return toast.error("Insufficient balance");
    
    setSubmitting(true);
    
    const details = withdrawMethod === "bank_account" ? bankDetails : cryptoDetails;
    
    const { error } = await supabase.rpc("request_withdrawal", {
      p_amount: amount,
      p_method: withdrawMethod,
      p_details: details as any
    });
    
    setSubmitting(false);
    
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Withdrawal request submitted successfully.");
      setShowWithdraw(false);
      setBalance(b => b - amount);
      // Optimistically insert to UI
      setTransactions([{
        id: crypto.randomUUID(),
        amount: -amount,
        type: "withdrawal",
        status: "pending",
        created_at: new Date().toISOString()
      }, ...transactions]);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <>
      <PageHeader title="Wallet & Referrals" subtitle="Earn 20% commission by recommending SimplePSM" />
      
      <div className="p-8 max-w-6xl mx-auto space-y-8">
        
        {/* Top Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Balance Card */}
          <div className="rounded-[24px] bg-gradient-to-br from-primary to-primary/80 p-8 text-primary-foreground shadow-xl shadow-primary/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Wallet className="w-32 h-32 transform rotate-12" />
            </div>
            
            <div className="relative z-10">
              <span className="text-primary-foreground/80 font-medium text-sm uppercase tracking-wider">Available Balance</span>
              <h2 className="text-5xl font-black tracking-tight mt-2">{formatCurrency(balance)}</h2>
              
              <div className="flex flex-wrap gap-3 mt-8">
                <button 
                  onClick={() => setShowWithdraw(true)}
                  className="bg-white text-primary px-6 py-2.5 rounded-full text-sm font-bold shadow-sm hover:bg-white/90 transition-all active:scale-95 flex items-center gap-2"
                >
                  <ArrowUpRight className="w-4 h-4" /> Withdraw Funds
                </button>
                
                {isAdminOrHR && (
                  <button className="bg-primary-foreground/20 backdrop-blur-sm border border-white/20 text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-sm hover:bg-primary-foreground/30 transition-all active:scale-95 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" /> Convert to Subscription
                  </button>
                )}
              </div>
            </div>
          </div>
          
          {/* Referral Card */}
          <div className="rounded-[24px] border border-border/60 bg-card p-8 shadow-xl shadow-black/5 flex flex-col justify-center">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold tracking-tight">Your Referral Link</h3>
                <p className="text-sm text-muted-foreground mt-1">Get 20% commission on every paid subscription that signs up via your link.</p>
              </div>
              <div className="bg-primary/10 text-primary p-3 rounded-2xl">
                <Building className="w-6 h-6" />
              </div>
            </div>
            
            <div className="flex items-center mt-4">
              <div className="flex-1 bg-muted/50 border border-border/60 rounded-l-xl py-3 px-4 text-sm font-mono truncate text-foreground/80 select-all">
                {referralCode ? `https://simplepsm.com/signup?ref=${referralCode}` : "Loading..."}
              </div>
              <button 
                onClick={handleCopyLink}
                className="bg-foreground text-background hover:bg-foreground/90 transition-colors px-4 py-3 rounded-r-xl border border-foreground border-l-0 flex items-center justify-center"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="rounded-[24px] border border-border/60 bg-card shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-border/50">
            <h3 className="text-base font-bold tracking-tight">Transaction History</h3>
          </div>
          
          {loading ? (
            <div className="p-12 flex justify-center text-primary"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground text-sm">
              <p>No transactions yet.</p>
              <p className="mt-1">Share your referral link to start earning!</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {transactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-4 px-6 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-full ${tx.amount > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'}`}>
                      {tx.amount > 0 ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-semibold text-sm capitalize">{tx.type.replace('_', ' ')}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{new Date(tx.created_at).toLocaleDateString()} • {tx.status}</p>
                    </div>
                  </div>
                  <div className={`font-bold ${tx.amount > 0 ? 'text-emerald-500' : 'text-foreground'}`}>
                    {tx.amount > 0 ? '+' : ''}{formatCurrency(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Withdrawal Modal */}
      {showWithdraw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[24px] border border-border/60 bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold tracking-tight mb-2">Request Withdrawal</h3>
            <p className="text-sm text-muted-foreground mb-6">Available to withdraw: {formatCurrency(balance)}</p>
            
            <form onSubmit={handleWithdrawal} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Amount ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  required 
                  max={balance}
                  value={withdrawAmount} 
                  onChange={(e) => setWithdrawAmount(e.target.value)} 
                  className="mt-1 w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm outline-none focus:border-primary/50 transition-colors" 
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1 mb-2 block">Payout Method</label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setWithdrawMethod("bank_account")} className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-medium transition-all ${withdrawMethod === "bank_account" ? "border-primary bg-primary/10 text-primary" : "border-border/60 bg-background hover:bg-muted/50"}`}>
                    <Building className="w-4 h-4" /> Bank Account
                  </button>
                  <button type="button" onClick={() => setWithdrawMethod("crypto")} className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-medium transition-all ${withdrawMethod === "crypto" ? "border-orange-500 bg-orange-500/10 text-orange-500" : "border-border/60 bg-background hover:bg-muted/50"}`}>
                    <Bitcoin className="w-4 h-4" /> Crypto
                  </button>
                </div>
              </div>

              {withdrawMethod === "bank_account" && (
                <div className="space-y-3 bg-muted/20 p-4 rounded-xl border border-border/40 mt-4">
                  <input required placeholder="Bank Name" value={bankDetails.bankName} onChange={e => setBankDetails({...bankDetails, bankName: e.target.value})} className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none" />
                  <input required placeholder="Account Name" value={bankDetails.accountName} onChange={e => setBankDetails({...bankDetails, accountName: e.target.value})} className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none" />
                  <input required placeholder="Account Number" value={bankDetails.accountNumber} onChange={e => setBankDetails({...bankDetails, accountNumber: e.target.value})} className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none" />
                </div>
              )}

              {withdrawMethod === "crypto" && (
                <div className="space-y-3 bg-orange-500/5 p-4 rounded-xl border border-orange-500/20 mt-4">
                  <select value={cryptoDetails.network} onChange={e => setCryptoDetails({...cryptoDetails, network: e.target.value})} className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none">
                    <option value="TRC20">USDT (TRC20)</option>
                    <option value="ERC20">USDT (ERC20)</option>
                    <option value="BTC">Bitcoin (BTC)</option>
                  </select>
                  <input required placeholder="Wallet Address" value={cryptoDetails.address} onChange={e => setCryptoDetails({...cryptoDetails, address: e.target.value})} className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm outline-none font-mono" />
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowWithdraw(false)} className="flex-1 py-3 rounded-full border border-border/60 font-medium text-sm hover:bg-muted/50 transition-colors">
                  Cancel
                </button>
                <button disabled={submitting || !withdrawAmount} type="submit" className="flex-[2] py-3 rounded-full bg-primary text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Submit Request <ArrowRight className="w-4 h-4" /></>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
