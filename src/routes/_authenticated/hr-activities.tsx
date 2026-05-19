import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ClipboardList, Clock, Calendar, Users, Filter, BarChart3,
  Search, ArrowUpDown, ChevronDown, CheckCircle2, AlertCircle, Laptop,
  PhoneCall, HeartHandshake, Megaphone, FileText, Coffee, User
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/hr-activities")({
  component: HRActivitiesPage,
});

interface ActivityLogWithStaff {
  id: string;
  title: string;
  description: string | null;
  category: string;
  hours_spent: number;
  logged_date: string;
  created_at: string;
  staff_id: string;
  staff: {
    full_name: string;
    email: string | null;
  } | null;
}

interface StaffMember {
  id: string;
  full_name: string;
  email: string | null;
}

const CATEGORIES = [
  { id: "development", label: "Software & IT", icon: Laptop, color: "from-blue-500 to-indigo-600", text: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
  { id: "sales", label: "Sales & CRM", icon: PhoneCall, color: "from-emerald-500 to-teal-600", text: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20" },
  { id: "support", label: "Client Support", icon: HeartHandshake, color: "from-amber-500 to-orange-600", text: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20" },
  { id: "marketing", label: "Marketing & Growth", icon: Megaphone, color: "from-purple-500 to-pink-600", text: "text-purple-500", bg: "bg-purple-500/10 border-purple-500/20" },
  { id: "admin", label: "Administrative / Ops", icon: FileText, color: "from-slate-500 to-slate-700", text: "text-slate-500", bg: "bg-slate-500/10 border-slate-500/20" },
  { id: "other", label: "Other Activity", icon: Coffee, color: "from-rose-500 to-rose-600", text: "text-rose-500", bg: "bg-rose-500/10 border-rose-500/20" },
];

function HRActivitiesPage() {
  const { profile, roles } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  
  // HR/Admin specific security guard
  const primaryRole = roles[0] || "staff";
  const isAuthorized = primaryRole === "admin" || primaryRole === "hr";

  // Data States
  const [logs, setLogs] = useState<ActivityLogWithStaff[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Filter States
  const [selectedStaffId, setSelectedStaffId] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30); // Default to last 30 days
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split("T")[0];
  });
  
  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!isAuthorized) {
      toast.error("Unauthorized: Restricted to HR and Administrator accounts");
      nav({ to: "/dashboard" });
      return;
    }

    if (profile?.company_id) {
      loadHRDashboardData(profile.company_id);
    }
  }, [profile, isAuthorized]);

  const loadHRDashboardData = async (companyId: string) => {
    setLoading(true);
    try {
      // 1. Fetch all staff members in the company
      const { data: st, error: stErr } = await supabase
        .from("staff")
        .select("id, full_name, email")
        .eq("company_id", companyId)
        .order("full_name");

      if (stErr) throw stErr;
      setStaffList(st ?? []);

      // 2. Fetch company activities
      await fetchActivities(companyId);
    } catch (err: any) {
      console.error("HR Dashboard error loading data:", err);
      toast.error("Failed to load activities database");
    } finally {
      setLoading(false);
    }
  };

  const fetchActivities = async (companyId: string) => {
    try {
      let queryBuilder = supabase
        .from("work_activities")
        .select(`
          id,
          title,
          description,
          category,
          hours_spent,
          logged_date,
          created_at,
          staff_id,
          staff (
            full_name,
            email
          )
        `)
        .eq("company_id", companyId)
        .order("logged_date", { ascending: false });

      const { data, error } = await queryBuilder;
      if (error) throw error;
      
      setLogs((data as any) ?? []);
    } catch (err) {
      console.error("Failed to fetch activity logs:", err);
      toast.error("Failed to load recent activities");
    }
  };

  // Perform client-side search & filters
  const filteredLogs = logs.filter(log => {
    // 1. Staff Filter
    if (selectedStaffId !== "all" && log.staff_id !== selectedStaffId) {
      // Check staff_id - wait! We need to make sure we compare using the raw log's staff_id.
      // Wait, let's see. Does the query return staff_id?
      // Ah! In our raw columns, we have `staff_id`. Let's ensure it maps correctly.
      // Let's cast log as any to obtain staff_id safely!
      const rawLog = log as any;
      if (rawLog.staff_id !== selectedStaffId) return false;
    }
    
    // 2. Category Filter
    if (selectedCategory !== "all" && log.category !== selectedCategory) return false;
    
    // 3. Date Filters
    if (startDate && log.logged_date < startDate) return false;
    if (endDate && log.logged_date > endDate) return false;
    
    // 4. Search queries
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchTitle = log.title.toLowerCase().includes(query);
      const matchDesc = log.description?.toLowerCase().includes(query) ?? false;
      const matchName = log.staff?.full_name.toLowerCase().includes(query) ?? false;
      if (!matchTitle && !matchDesc && !matchName) return false;
    }

    return true;
  });

  // Analytics Metric Computations
  const totalHoursLogged = filteredLogs.reduce((acc, curr) => acc + curr.hours_spent, 0);
  const activeStaffIds = new Set(filteredLogs.map(l => (l as any).staff_id));
  const activeContributorsCount = activeStaffIds.size;
  const avgHoursPerUser = activeContributorsCount > 0 ? (totalHoursLogged / activeContributorsCount).toFixed(1) : "0";

  // Category aggregate breakdown
  const categorySummary = CATEGORIES.map(cat => {
    const hours = filteredLogs.filter(l => l.category === cat.id).reduce((acc, curr) => acc + curr.hours_spent, 0);
    return { ...cat, hours };
  }).filter(c => c.hours > 0).sort((a, b) => b.hours - a.hours);

  const topCategoryName = categorySummary.length > 0 ? categorySummary[0].label : "N/A";

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary/10 via-indigo-500/5 to-transparent border border-primary/10 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 relative">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent flex items-center gap-2">
              <BarChart3 className="h-7 w-7 text-primary" /> Daily Activities & CRM Analytics
            </h1>
            <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
              Consolidated workspace timesheets and workload distributions. Strictly secure and authorized for Admin and HR members only.
            </p>
          </div>
        </div>
      </div>

      {/* Metric Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Logged Workload</span>
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black tracking-tight">{totalHoursLogged} hrs</h3>
            <p className="text-xs text-muted-foreground font-semibold mt-1">Across selected dates</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active Contributors</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black tracking-tight">{activeContributorsCount} staff</h3>
            <p className="text-xs text-muted-foreground font-semibold mt-1">Out of {staffList.length} total staff</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Avg. Contribution / Staff</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <User className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black tracking-tight">{avgHoursPerUser} hrs</h3>
            <p className="text-xs text-muted-foreground font-semibold mt-1">Total hours divided by staff count</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Top Output Channel</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black tracking-tight truncate">{topCategoryName}</h3>
            <p className="text-xs text-muted-foreground font-semibold mt-1">Category with the highest logged hours</p>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        <h3 className="text-sm font-bold tracking-tight mb-4 flex items-center gap-2 text-muted-foreground">
          <Filter className="h-4 w-4 text-primary" /> Filter and Sort Workspace Logs
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Staff Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Team Member</label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors"
            >
              <option value="all">All Members</option>
              {staffList.map(st => (
                <option key={st.id} value={st.id}>{st.full_name}</option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Work Channel</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-colors"
            />
          </div>

          {/* Search bar */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Search logs</label>
            <div className="relative mt-1.5">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/60" />
              <input
                placeholder="Search accomplishments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-border/60 bg-background pl-10 pr-4 py-2 text-xs outline-none focus:border-primary/50 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Overall Team Utilization Chart (lg:col-span-4) */}
        {totalHoursLogged > 0 && (
          <div className="lg:col-span-4 rounded-2xl border border-border/60 bg-card p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold tracking-tight mb-1">Company Distribution</h3>
              <p className="text-xs text-muted-foreground">Percentage split of team productivity</p>
            </div>

            {/* Visual breakdown progress bars */}
            <div className="space-y-4 my-6">
              {categorySummary.map(cat => {
                const percent = (cat.hours / totalHoursLogged) * 100;
                const Icon = cat.icon;
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <div className="flex items-center gap-2">
                        <div className={`p-1 rounded-lg ${cat.bg}`}>
                          <Icon className={`h-3.5 w-3.5 ${cat.text}`} />
                        </div>
                        <span className="text-muted-foreground font-bold">{cat.label}</span>
                      </div>
                      <span className="font-extrabold">{cat.hours}h ({Math.round(percent)}%)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-border/30 overflow-hidden">
                      <div 
                        className={`h-full rounded-full bg-gradient-to-r ${cat.color}`} 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1 bg-accent/40 p-2.5 rounded-xl border border-border/50">
              <AlertCircle className="h-3.5 w-3.5 text-primary flex-shrink-0" />
              This breakdown compiles all filtered logs for the selected date bounds.
            </div>
          </div>
        )}

        {/* Right: Timesheet logs chronology (lg:col-span-8 or 12 depending on chart existence) */}
        <div className={totalHoursLogged > 0 ? "lg:col-span-8 space-y-4" : "lg:col-span-12 space-y-4"}>
          <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-primary" /> Logged Accomplishments ({filteredLogs.length} matching)
              </h3>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground/20 mb-3" />
                <p className="text-sm font-medium">No work activities recorded for these bounds.</p>
                <p className="text-xs text-muted-foreground mt-1">Try broadening your date boundaries or filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/50 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="pb-3 pl-2">Staff Member</th>
                      <th className="pb-3">Work Log Title</th>
                      <th className="pb-3">Channel</th>
                      <th className="pb-3">Hours</th>
                      <th className="pb-3 pr-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30 text-xs">
                    {filteredLogs.map(log => {
                      const catDetails = CATEGORIES.find(c => c.id === log.category) || CATEGORIES[5];
                      const CatIcon = catDetails.icon;
                      
                      return (
                        <tr key={log.id} className="hover:bg-accent/15 transition-colors group">
                          <td className="py-4 pl-2 font-bold text-foreground">
                            {log.staff?.full_name || "Unknown Staff"}
                            <div className="text-[10px] font-medium text-muted-foreground/75 truncate max-w-[120px]">
                              {log.staff?.email || "No email"}
                            </div>
                          </td>
                          <td className="py-4 max-w-sm">
                            <span className="font-semibold text-foreground block group-hover:text-primary transition-colors leading-relaxed">
                              {log.title}
                            </span>
                            {log.description && (
                              <span className="text-[10px] text-muted-foreground/80 block mt-1.5 bg-background/55 border border-border/40 p-2 rounded-lg leading-relaxed font-medium">
                                {log.description}
                              </span>
                            )}
                          </td>
                          <td className="py-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${catDetails.bg}`}>
                              <CatIcon className={`h-3 w-3 ${catDetails.text}`} /> {catDetails.label}
                            </span>
                          </td>
                          <td className="py-4 font-extrabold text-foreground">
                            {log.hours_spent}h
                          </td>
                          <td className="py-4 text-muted-foreground font-semibold pr-2">
                            {log.logged_date}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
