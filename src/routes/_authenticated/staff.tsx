import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/ui-bits";
import { toast } from "sonner";
import { Plus, Trash2, AlertTriangle, ArrowRight, Lock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/staff")({ component: StaffPage });

type Dept = { id: string; name: string };
type Staff = { id: string; full_name: string; employee_code: string | null; email: string | null; department_id: string | null; status: string };

function StaffPage() {
  const { profile } = useAuth();
  const [depts, setDepts] = useState<Dept[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [newDept, setNewDept] = useState("");
  const [companyPlan, setCompanyPlan] = useState<string>("free");
  const [form, setForm] = useState({ full_name: "", employee_code: "", email: "", department_id: "" });

  const load = async () => {
    if (!profile?.company_id) return;
    const [{ data: d }, { data: s }, { data: company }] = await Promise.all([
      supabase.from("departments").select("*").order("name"),
      supabase.from("staff").select("*").order("full_name"),
      supabase.from("companies").select("plan").eq("id", profile.company_id as string).maybeSingle()
    ]);
    setDepts((d as Dept[]) ?? []);
    setStaff((s as Staff[]) ?? []);
    if (company) {
      setCompanyPlan(company.plan || "free");
    }
  };

  useEffect(() => { if (profile?.company_id) load(); }, [profile?.company_id]);

  const getPlanLimit = (plan: string) => {
    if (plan === "premium") return 50;
    if (plan === "advance") return 200;
    if (plan === "enterprise") return Infinity;
    return 10; // free
  };

  const limit = getPlanLimit(companyPlan);
  const isLimitReached = staff.length >= limit;

  const getPlanName = (plan: string) => {
    if (plan === "premium") return "Corporate Premium";
    if (plan === "advance") return "Advanced Plan";
    if (plan === "enterprise") return "Enterprise Plan";
    return "Free Starter";
  };

  const addDept = async () => {
    if (!newDept.trim() || !profile?.company_id) return;
    const { error } = await supabase.from("departments").insert({ name: newDept, company_id: profile.company_id });
    if (error) return toast.error(error.message);
    setNewDept(""); load();
  };

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.company_id) return;
    if (isLimitReached) {
      return toast.error(`You have reached the ${getPlanName(companyPlan)} staff limit of ${limit} members. Please upgrade your subscription tier.`);
    }

    const { error } = await supabase.from("staff").insert({ ...form, department_id: form.department_id || null, company_id: profile.company_id });
    if (error) return toast.error(error.message);
    setForm({ full_name: "", employee_code: "", email: "", department_id: "" });
    toast.success("Staff added"); load();
  };

  const removeStaff = async (id: string) => {
    if (!confirm("Remove this staff member?")) return;
    await supabase.from("staff").delete().eq("id", id);
    load();
  };

  return (
    <>
      <PageHeader title="Staff" subtitle="Manage employees and departments" />
      
      <div className="grid gap-6 p-8 md:grid-cols-3">
        <div className="space-y-4 md:col-span-1">
          {/* Dynamic Plan Limit Alert Card */}
          {isLimitReached && (
            <div className="rounded-[20px] border border-amber-500/30 bg-amber-500/5 p-5 shadow-lg relative overflow-hidden animate-in fade-in duration-300">
              <div className="flex gap-3">
                <div className="rounded-lg bg-amber-500/20 p-2 text-amber-500 h-9 w-9 shrink-0 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-foreground">Staff Limit Reached</h4>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Your {getPlanName(companyPlan)} workspace is capped at <span className="font-bold text-foreground">{limit}</span> staff members. Upgrade your plan to invite or add more personnel.
                  </p>
                  <Link 
                    to="/pricing" 
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline pt-1.5 transition-colors group"
                  >
                    View Pricing Plans <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Invite Section */}
          <div className={`rounded-lg border bg-card p-5 relative overflow-hidden transition-all duration-300 ${isLimitReached ? "opacity-75" : ""}`}>
            <h3 className="font-medium flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" /> Invite Staff
            </h3>
            <p className="text-xs text-muted-foreground mt-1 mb-3">
              Share this secure link with your team so they can automatically join your workspace.
            </p>
            {isLimitReached ? (
              <button 
                onClick={() => toast.error("Staff capacity limit reached. Please upgrade your subscription plan to add more members.")}
                className="w-full flex items-center justify-center gap-1.5 rounded-md bg-muted text-muted-foreground py-2 text-sm font-semibold cursor-not-allowed border border-border/40"
              >
                <Lock className="h-3.5 w-3.5" /> Invite Locked
              </button>
            ) : (
              <button 
                onClick={() => {
                  const link = `${window.location.origin}/join/${profile?.company_id}`;
                  navigator.clipboard.writeText(link);
                  toast.success("Invite link copied to clipboard!");
                }}
                className="w-full rounded-md bg-primary/10 text-primary py-2 text-sm font-semibold hover:bg-primary/20 transition-colors"
              >
                Copy Invite Link
              </button>
            )}
          </div>

          {/* Departments Section */}
          <div className="rounded-lg border bg-card p-5">
            <h3 className="font-medium">Departments</h3>
            <div className="mt-3 flex gap-2">
              <input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="New department" className="flex-1 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 transition-all" />
              <button onClick={addDept} className="rounded-md bg-primary px-3 text-primary-foreground hover:opacity-90 transition-opacity"><Plus className="h-4 w-4" /></button>
            </div>
            <ul className="mt-4 space-y-1 text-sm">
              {depts.map((d) => <li key={d.id} className="rounded-md px-2 py-1 hover:bg-muted">{d.name}</li>)}
              {depts.length === 0 && <li className="text-muted-foreground">No departments yet.</li>}
            </ul>
          </div>

          {/* Add Staff Form Section */}
          <form onSubmit={addStaff} className={`space-y-3 rounded-lg border bg-card p-5 transition-all duration-300 ${isLimitReached ? "opacity-75" : ""}`}>
            <h3 className="font-medium">Add staff</h3>
            <input 
              required 
              disabled={isLimitReached}
              placeholder="Full name" 
              value={form.full_name} 
              onChange={(e) => setForm({ ...form, full_name: e.target.value })} 
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:bg-muted disabled:cursor-not-allowed transition-all" 
            />
            <input 
              disabled={isLimitReached}
              placeholder="Employee code" 
              value={form.employee_code} 
              onChange={(e) => setForm({ ...form, employee_code: e.target.value })} 
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:bg-muted disabled:cursor-not-allowed transition-all" 
            />
            <input 
              disabled={isLimitReached}
              type="email" 
              placeholder="Email" 
              value={form.email} 
              onChange={(e) => setForm({ ...form, email: e.target.value })} 
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:bg-muted disabled:cursor-not-allowed transition-all" 
            />
            <select 
              disabled={isLimitReached}
              value={form.department_id} 
              onChange={(e) => setForm({ ...form, department_id: e.target.value })} 
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:bg-muted disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <option value="">No department</option>
              {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <button 
              disabled={isLimitReached}
              className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed transition-all"
            >
              {isLimitReached ? "Add Locked" : "Add"}
            </button>
          </form>
        </div>

        <div className="md:col-span-2 rounded-lg border bg-card">
          <div className="border-b px-5 py-4 font-medium flex items-center justify-between">
            <span>All staff ({staff.length})</span>
            <span className="text-xs text-muted-foreground">
              Capacity: <span className="font-bold text-foreground">{staff.length}</span> / {limit === Infinity ? "Unlimited" : limit}
            </span>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr><th className="px-5 py-2">Name</th><th>Code</th><th>Department</th><th>Email</th><th></th></tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="px-5 py-3 font-medium flex items-center gap-2">
                    <span>{s.full_name}</span>
                    {s.status === "leave" && (
                      <span className="inline-flex rounded-full bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-500">
                        🏝️ On Leave
                      </span>
                    )}
                  </td>
                  <td>{s.employee_code ?? "—"}</td>
                  <td>{depts.find((d) => d.id === s.department_id)?.name ?? "—"}</td>
                  <td>{s.email ?? "—"}</td>
                  <td className="pr-5 text-right"><button onClick={() => removeStaff(s.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button></td>
                </tr>
              ))}
              {staff.length === 0 && <tr><td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">No staff yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
