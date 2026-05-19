import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ClipboardList, Clock, Plus, Trash2, Calendar, Layout,
  Coffee, Laptop, PhoneCall, HeartHandshake, Megaphone, FileText, CheckCircle2
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/activities")({
  component: StaffActivitiesPage,
});

interface ActivityLog {
  id: string;
  title: string;
  description: string | null;
  category: string;
  hours_spent: number;
  logged_date: string;
  created_at: string;
}

const CATEGORIES = [
  { id: "development", label: "Software & IT", icon: Laptop, color: "from-blue-500 to-indigo-600", text: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  { id: "sales", label: "Sales & CRM", icon: PhoneCall, color: "from-emerald-500 to-teal-600", text: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20" },
  { id: "support", label: "Client Support", icon: HeartHandshake, color: "from-amber-500 to-orange-600", text: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
  { id: "marketing", label: "Marketing & Growth", icon: Megaphone, color: "from-purple-500 to-pink-600", text: "text-purple-500", bg: "bg-purple-500/10 border-purple-500/20" },
  { id: "admin", label: "Administrative / Ops", icon: FileText, color: "from-slate-500 to-slate-700", text: "text-slate-500", bg: "bg-slate-500/10 border-slate-500/20" },
  { id: "other", label: "Other Activity", icon: Coffee, color: "from-rose-500 to-rose-600", text: "text-rose-500", bg: "bg-rose-500/10 border-rose-500/20" },
];

function StaffActivitiesPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [staffId, setStaffId] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  
  // Logs State
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  
  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("development");
  const [hoursSpent, setHoursSpent] = useState<number>(1);
  const [loggedDate, setLoggedDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    if (!profile) return;
    
    (async () => {
      try {
        // Fetch staff record for currently logged-in user
        const { data: st, error: stErr } = await supabase
          .from("staff")
          .select("id, company_id")
          .eq("user_id", profile.id)
          .maybeSingle();

        if (stErr) throw stErr;
        
        if (st) {
          setStaffId(st.id);
          setCompanyId(st.company_id);
          // Fetch logs
          fetchLogs(st.id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error("Error loading activities setup:", err);
        setLoading(false);
      }
    })();
  }, [profile]);

  const fetchLogs = async (sId: string) => {
    try {
      const { data, error } = await supabase
        .from("work_activities")
        .select("*")
        .eq("staff_id", sId)
        .order("logged_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setLogs((data as ActivityLog[]) ?? []);
    } catch (err) {
      console.error("Failed to fetch activity logs:", err);
      toast.error("Failed to load activity logs");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Please enter a valid activity title");
    if (!staffId || !companyId) return toast.error("Staff workspace configuration missing");

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("work_activities")
        .insert({
          company_id: companyId,
          staff_id: staffId,
          title: title.trim(),
          description: description.trim() || null,
          category,
          hours_spent: hoursSpent,
          logged_date: loggedDate,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success("Activity logged successfully!");
      setTitle("");
      setDescription("");
      setHoursSpent(1);
      
      // Refresh timeline
      fetchLogs(staffId);
    } catch (err: any) {
      console.error("Failed to save activity:", err);
      toast.error(err.message || "Failed to log activity");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    if (!confirm("Are you sure you want to delete this activity log?")) return;
    
    try {
      const { error } = await supabase
        .from("work_activities")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Activity log deleted");
      if (staffId) fetchLogs(staffId);
    } catch (err: any) {
      console.error("Failed to delete activity log:", err);
      toast.error(err.message || "Failed to delete log");
    }
  };

  // Helper Stats calculations
  const todayDateStr = new Date().toISOString().split("T")[0];
  const logsToday = logs.filter(l => l.logged_date === todayDateStr);
  const hoursToday = logsToday.reduce((acc, curr) => acc + curr.hours_spent, 0);

  // Weekly hours logged (last 7 days including today)
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const logsThisWeek = logs.filter(l => new Date(l.logged_date) >= oneWeekAgo);
  const hoursThisWeek = logsThisWeek.reduce((acc, curr) => acc + curr.hours_spent, 0);

  // Category breakdown for charts
  const categoryStats = CATEGORIES.map(cat => {
    const totalHours = logs.filter(l => l.category === cat.id).reduce((acc, curr) => acc + curr.hours_spent, 0);
    return { ...cat, totalHours };
  }).filter(c => c.totalHours > 0);

  const grandTotalHours = categoryStats.reduce((acc, curr) => acc + curr.totalHours, 0);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!staffId) {
    return (
      <div className="mx-auto max-w-xl text-center py-16 space-y-4">
        <ClipboardList className="mx-auto h-16 w-16 text-muted-foreground/30 animate-pulse" />
        <h2 className="text-xl font-bold tracking-tight">Active Workspace Profile Missing</h2>
        <p className="text-muted-foreground text-sm">
          You do not have a registered staff profile in this workspace. Please contact your company administrator to invite or approve your staff record.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-500/10 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 relative">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent">
              Daily Work Activity Logger
            </h1>
            <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
              Document your daily accomplishments, log productive hours, and view analytics securely. Only visible to you and your HR team.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-3.5 py-1.5 text-xs font-semibold text-indigo-500">
              <Clock className="h-3.5 w-3.5" /> {hoursToday}h Logged Today
            </span>
          </div>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Logger Form & Personal Stats (lg:col-span-5) */}
        <div className="lg:col-span-5 space-y-8">
          {/* Daily Goal card */}
          <div className="rounded-2xl border border-border/60 bg-card/45 backdrop-blur-sm p-6 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-5 pointer-events-none">
              <Layout className="h-36 w-36 text-primary" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">Today's Utilization Goal</h3>
            <div className="flex items-center justify-between mb-2">
              <div className="space-y-1">
                <span className="text-3xl font-black tracking-tight">{hoursToday}</span>
                <span className="text-muted-foreground text-sm font-semibold"> / 8.0 hours logged</span>
              </div>
              <span className="text-xs font-bold bg-primary/10 text-primary px-2.5 py-1 rounded-full border border-primary/20">
                {Math.min(Math.round((hoursToday / 8) * 100), 100)}% Complete
              </span>
            </div>
            {/* Progress line */}
            <div className="h-2 w-full rounded-full bg-border/40 overflow-hidden mt-3">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-primary to-indigo-600 transition-all duration-500" 
                style={{ width: `${Math.min((hoursToday / 8) * 100, 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground font-medium mt-3">
              {hoursToday >= 8 ? "🎉 Great work! Daily target achieved." : `Log ${8 - hoursToday} more hours to meet standard active workload.`}
            </p>
          </div>

          {/* Activity Entry Form */}
          <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold tracking-tight mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" /> Log New Accomplishment
            </h3>
            
            <form onSubmit={handleSaveActivity} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">What did you achieve? (Title)</label>
                <input
                  required
                  placeholder="e.g. Completed migration of user auth to Supabase"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Activity Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Hours Spent</label>
                  <input
                    type="number"
                    min="0.25"
                    max="24"
                    step="0.25"
                    required
                    value={hoursSpent}
                    onChange={(e) => setHoursSpent(parseFloat(e.target.value) || 1)}
                    className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Activity Date</label>
                  <input
                    type="date"
                    required
                    value={loggedDate}
                    onChange={(e) => setLoggedDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Detailed Description / Data Entries (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="Provide any extra context, metrics, links, or client notes here..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/10 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-50 mt-2"
              >
                {saving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Save Activity Log
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: Visual Analytics & Timeline (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-8">
          {/* Personal Time Allocation Analytics */}
          {grandTotalHours > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold tracking-tight">Your Productivity Allocation</h3>
                <span className="text-xs text-muted-foreground font-semibold">Total logged: {grandTotalHours} hrs</span>
              </div>
              
              {/* Stacked Percentage bar */}
              <div className="h-5 w-full rounded-full bg-border/20 overflow-hidden flex mt-2">
                {categoryStats.map(cat => {
                  const percent = (cat.totalHours / grandTotalHours) * 100;
                  return (
                    <div
                      key={cat.id}
                      className={`h-full bg-gradient-to-r ${cat.color} transition-all duration-300 relative group`}
                      style={{ width: `${percent}%` }}
                      title={`${cat.label}: ${cat.totalHours}h (${Math.round(percent)}%)`}
                    />
                  );
                })}
              </div>

              {/* Legends with Details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
                {categoryStats.map(cat => {
                  const percent = (cat.totalHours / grandTotalHours) * 100;
                  const Icon = cat.icon;
                  return (
                    <div key={cat.id} className="p-3.5 rounded-xl border border-border/50 bg-background/50 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${cat.bg}`}>
                          <Icon className={`h-3.5 w-3.5 ${cat.text}`} />
                        </div>
                        <span className="text-[11px] font-bold text-muted-foreground truncate">{cat.label}</span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-lg font-extrabold tracking-tight">{cat.totalHours}h</span>
                        <span className="text-xs font-semibold text-muted-foreground">{Math.round(percent)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Activity Logs Timeline */}
          <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <h3 className="text-sm font-bold tracking-tight mb-6 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" /> Activity History ({logs.length} logs)
            </h3>

            {logs.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground/20 mb-3" />
                <p className="text-sm font-medium">No activity entries found.</p>
                <p className="text-xs text-muted-foreground mt-1">Start filling in the logging form on the left!</p>
              </div>
            ) : (
              <div className="space-y-6 relative before:absolute before:left-6 before:top-4 before:bottom-4 before:w-[1px] before:bg-border/60">
                {logs.map((log) => {
                  const catDetails = CATEGORIES.find(c => c.id === log.category) || CATEGORIES[5];
                  const CatIcon = catDetails.icon;
                  
                  return (
                    <div key={log.id} className="relative pl-12 group transition-all">
                      {/* Timeline Dot/Icon */}
                      <div className={`absolute left-2.5 top-0.5 grid h-7 w-7 place-items-center rounded-lg ${catDetails.bg} border border-border/60 shadow-sm z-10 transition-transform group-hover:scale-110`}>
                        <CatIcon className={`h-3.5 w-3.5 ${catDetails.text}`} />
                      </div>

                      {/* Timeline Content */}
                      <div className="p-4 rounded-xl border border-border/50 bg-background/55 hover:bg-background/80 transition-colors shadow-sm relative">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <div className="space-y-0.5">
                            <h4 className="text-sm font-bold text-foreground leading-snug">{log.title}</h4>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span className="font-semibold text-primary">{catDetails.label}</span>
                              <span>•</span>
                              <span className="flex items-center gap-1 font-medium"><Calendar className="h-3 w-3" /> {log.logged_date}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3.5 self-start sm:self-center">
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold bg-accent text-accent-foreground px-2.5 py-1 rounded-full border border-border/60">
                              <Clock className="h-3 w-3 text-muted-foreground" /> {log.hours_spent}h
                            </span>
                            <button
                              onClick={() => handleDeleteActivity(log.id)}
                              className="text-muted-foreground/60 hover:text-destructive transition-colors p-1"
                              title="Delete Log"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {log.description && (
                          <p className="text-xs text-muted-foreground/90 leading-relaxed mt-2 border-t border-border/40 pt-2 font-medium">
                            {log.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
