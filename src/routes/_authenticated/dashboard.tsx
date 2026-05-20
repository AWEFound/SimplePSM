import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageHeader, StatCard, StatusPill } from "@/components/ui-bits";
import { fmtDateTime } from "@/lib/format";
import { toast } from "sonner";
import { 
  Building2, Users, Calendar, Activity, CheckCircle2, ClipboardList, Clock, 
  UserCheck, AlertCircle, Plus, Trash2, ArrowRight, ShieldAlert, Sparkles,
  ListTodo, FileText, Check, Mail, UserX, Shield
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

type CheckIn = { 
  id: string; 
  staff_id: string; 
  type: string; 
  status: string; 
  occurred_at: string; 
  gps_lat: number | null; 
  gps_lng: number | null 
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  staff_id: string;
};

type Organization = {
  id: string;
  name: string;
  created_at: string;
  plan?: string;
  billing_cycle?: string;
  subscription_status?: string;
  staff_count?: number;
};

function Dashboard() {
  const { profile, roles, loading: authLoading } = useAuth();
  const primaryRole = roles[0] || "staff";

  // State for Organization Admin & HR
  const [today, setToday] = useState<CheckIn[]>([]);
  const [staffCount, setStaffCount] = useState(0);
  const [onLeaveCount, setOnLeaveCount] = useState(0);
  const [staffById, setStaffById] = useState<Record<string, { full_name: string; status?: string }>>({});
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);
  const [companyTasks, setCompanyTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // State for Staff / User
  const [myStaffRecord, setMyStaffRecord] = useState<{ id: string; full_name: string } | null>(null);
  const [myTasks, setMyTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [taskFilter, setTaskFilter] = useState<"all" | "pending" | "completed">("all");
  const [myCheckIns, setMyCheckIns] = useState<CheckIn[]>([]);

  // State for Super Admin
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [superAdminTab, setSuperAdminTab] = useState<"organizations" | "users">("organizations");
  const [globalStats, setGlobalStats] = useState({
    totalOrgs: 0,
    totalStaff: 0,
    totalCheckinsToday: 0
  });

  // State for Super Admin Plan Manager Modal
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [modalForm, setModalForm] = useState({
    plan: "free",
    billing_cycle: "monthly",
    subscription_status: "active",
  });
  const [savingPlan, setSavingPlan] = useState(false);

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg) return;
    try {
      setSavingPlan(true);
      const { error } = await supabase
        .from("companies")
        .update({
          plan: modalForm.plan,
          billing_cycle: modalForm.billing_cycle,
          subscription_status: modalForm.subscription_status,
        })
        .eq("id", selectedOrg.id);

      if (error) throw error;
      
      toast.success(`Successfully updated subscription for ${selectedOrg.name}!`);
      
      // Update local state dynamically
      setOrganizations((prev) =>
        prev.map((o) =>
          o.id === selectedOrg.id
            ? {
                ...o,
                plan: modalForm.plan,
                billing_cycle: modalForm.billing_cycle,
                subscription_status: modalForm.subscription_status,
              }
            : o
        )
      );
      setShowPlanModal(false);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeleteCompany = async (companyId: string, name: string) => {
    const confirmation = window.confirm(
      `CRITICAL ACTION:\nAre you sure you want to permanently delete the organization "${name}"?\n\nThis will permanently purge all settings, staff members, check-ins, task cards, and dashboard history associated with this organization! This action is absolute and cannot be undone.`
    );
    if (!confirmation) return;

    try {
      const { error } = await supabase.rpc("delete_company_by_super_admin", {
        target_company_id: companyId,
      });

      if (error) throw error;

      toast.success(`Successfully deleted organization "${name}"!`);
      setOrganizations((prev) => prev.filter((o) => o.id !== companyId));
      setGlobalStats((prev) => ({
        ...prev,
        totalOrgs: Math.max(prev.totalOrgs - 1, 0),
      }));
    } catch (err) {
      toast.error((err as Error).message || "Failed to delete organization");
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    const confirmation = window.confirm(
      `CRITICAL ACTION:\nAre you sure you want to permanently delete the user account "${email}"?\n\nThis will completely purge their credentials, user profile details, user roles, and wallet information! This action is absolute and cannot be undone.`
    );
    if (!confirmation) return;

    try {
      const { error } = await supabase.rpc("delete_user_by_super_admin", {
        target_user_id: userId,
      });

      if (error) throw error;

      toast.success(`Successfully deleted user "${email}"!`);
      setProfiles((prev) => prev.filter((p) => p.id !== userId));
      setGlobalStats((prev) => ({
        ...prev,
        totalStaff: Math.max(prev.totalStaff - 1, 0),
      }));
    } catch (err) {
      toast.error((err as Error).message || "Failed to delete user account");
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);

    if (primaryRole === "super_admin") {
      // Super Admin: Fetch global system details
      (async () => {
        try {
          const [{ data: orgs }, { count: staffCount }, { data: profs }] = await Promise.all([
            supabase.from("companies").select("*").order("created_at", { ascending: false }),
            supabase.from("staff").select("id", { count: "exact", head: true }),
            supabase.from("profiles").select("*").order("created_at", { ascending: false }),
          ]);
          
          const start = new Date(); start.setHours(0, 0, 0, 0);
          const { count: ciToday } = await supabase.from("check_ins").select("id", { count: "exact", head: true }).gte("occurred_at", start.toISOString());

          setOrganizations((orgs ?? []) as Organization[]);
          setProfiles(profs ?? []);
          setGlobalStats({
            totalOrgs: orgs?.length ?? 0,
            totalStaff: staffCount ?? 0,
            totalCheckinsToday: ciToday ?? 0
          });
        } catch (err) {
          console.error("Super Admin dashboard error:", err);
        } finally {
          setLoading(false);
        }
      })();
    } else if (primaryRole === "admin" || primaryRole === "hr") {
      const companyId = profile.company_id;
      if (!companyId) {
        setLoading(false);
        return;
      }
      // Organization Admin & HR Dashboard Setup
      const start = new Date(); start.setHours(0, 0, 0, 0);
      let channel: any = null;
      (async () => {
        try {
          const [{ data: ci }, { data: st }, { count: pendingCount }, { data: tasks }] = await Promise.all([
            supabase.from("check_ins").select("*").eq("company_id", companyId).gte("occurred_at", start.toISOString()).order("occurred_at", { ascending: false }),
            supabase.from("staff").select("id, full_name, status").eq("company_id", companyId),
            supabase.from("check_ins").select("id", { count: "exact", head: true }).eq("company_id", companyId).eq("verification_status", "pending_review"),
            supabase.from("tasks").select("*").eq("company_id", companyId).order("created_at", { ascending: false })
          ]);
          
          setToday((ci as CheckIn[]) ?? []);
          
          const activeStaff = (st ?? []).filter((s: any) => s.status !== "leave");
          const leaveStaff = (st ?? []).filter((s: any) => s.status === "leave");
          
          setStaffCount(activeStaff.length);
          setOnLeaveCount(leaveStaff.length);
          setPendingReviewsCount(pendingCount ?? 0);
          setCompanyTasks((tasks as Task[]) ?? []);
          
          const map: Record<string, { full_name: string; status?: string }> = {};
          (st ?? []).forEach((s: { id: string; full_name: string; status?: string }) => { 
            map[s.id] = { full_name: s.full_name, status: s.status }; 
          });
          setStaffById(map);

          // Subscribe to tasks table real-time changes
          channel = supabase
            .channel("company-tasks-live-sync")
            .on(
              "postgres_changes",
              {
                event: "*",
                schema: "public",
                table: "tasks",
                filter: `company_id=eq.${profile.company_id}`
              },
              (payload) => {
                console.log("[Realtime Company Task Update]", payload);
                if (payload.eventType === "INSERT") {
                  const newTask = payload.new as Task;
                  setCompanyTasks((prev) => [newTask, ...prev]);
                  toast.info(`Task added by staff: "${newTask.title}"`);
                } else if (payload.eventType === "UPDATE") {
                  const updatedTask = payload.new as Task;
                  setCompanyTasks((prev) =>
                    prev.map((t) => (t.id === updatedTask.id ? updatedTask : t))
                  );
                  if (updatedTask.status === "completed") {
                    toast.success(`Task marked completed: "${updatedTask.title}" 🎉`);
                  } else {
                    toast.info(`Task updated: "${updatedTask.title}"`);
                  }
                } else if (payload.eventType === "DELETE") {
                  const deletedId = payload.old.id;
                  setCompanyTasks((prev) => prev.filter((t) => t.id !== deletedId));
                }
              }
            )
            .subscribe();
        } catch (err) {
          console.error("Admin/HR dashboard error:", err);
        } finally {
          setLoading(false);
        }
      })();

      return () => {
        if (channel) {
          supabase.removeChannel(channel);
        }
      };
    } else {
      // User / Staff Dashboard Setup
      (async () => {
        try {
          // Fetch current user's staff record
          let { data: staffData } = await supabase
            .from("staff")
            .select("id, full_name")
            .eq("user_id", profile.id)
            .maybeSingle();

          // Self-healing / Auto-binding logic
          if (!staffData && profile.email) {
            console.log("[Dashboard] Staff record by user_id not found. Attempting lookup by email:", profile.email);
            // Try to find by email
            const { data: byEmail } = await supabase
              .from("staff")
              .select("id, full_name, user_id")
              .eq("email", profile.email)
              .maybeSingle();

            if (byEmail) {
              console.log("[Dashboard] Staff record found by email. Auto-binding user_id:", profile.id);
              // Auto-bind user_id to staff record!
              const { data: updated, error: bindErr } = await supabase
                .from("staff")
                .update({ user_id: profile.id })
                .eq("id", byEmail.id)
                .select("id, full_name")
                .single();
              
              if (!bindErr && updated) {
                staffData = updated;
              }
            } else {
              console.log("[Dashboard] No staff record found by email. Auto-provisioning new active staff record...");
              // Auto-provision a default staff record so they can use the platform immediately
              const { data: newStaff, error: createErr } = await supabase
                .from("staff")
                .insert({
                  company_id: profile.company_id!,
                  user_id: profile.id,
                  full_name: profile.full_name || profile.email.split("@")[0],
                  email: profile.email,
                  status: "active"
                })
                .select("id, full_name")
                .single();
              
              if (!createErr && newStaff) {
                console.log("[Dashboard] Auto-provisioned staff record successfully:", newStaff);
                staffData = newStaff;
              } else {
                console.error("[Dashboard] Auto-provisioning staff failed:", createErr);
              }
            }
          }

          if (staffData) {
            setMyStaffRecord(staffData);

            // Fetch personal check-ins
            const { data: cis } = await supabase
              .from("check_ins")
              .select("*")
              .eq("staff_id", staffData.id)
              .order("occurred_at", { ascending: false })
              .limit(10);
            setMyCheckIns((cis as CheckIn[]) ?? []);

            // Fetch personal tasks
            const { data: tasks } = await supabase
              .from("tasks")
              .select("*")
              .eq("staff_id", staffData.id)
              .order("created_at", { ascending: false });
            setMyTasks((tasks as Task[]) ?? []);
          }
        } catch (err) {
          console.error("Staff dashboard error:", err);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [profile?.company_id, primaryRole, profile?.id]);

  // Tasks Interaction Handlers (Staff Dashboard)
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("[AddTask] Triggered. Title:", newTaskTitle, "Staff Record:", myStaffRecord, "Company ID:", profile?.company_id);
    
    if (!newTaskTitle.trim()) {
      toast.error("Task title cannot be empty");
      return;
    }
    if (!profile?.company_id) {
      toast.error("Error: Workspace context missing");
      return;
    }
    let staffRecord = myStaffRecord;
    
    if (!staffRecord && profile?.id && profile?.email) {
      console.log("[AddTask] No staff record in state. Attempting hot self-healing...");
      // 1. Try to fetch from DB
      const { data: dbStaff } = await supabase
        .from("staff")
        .select("id, full_name")
        .eq("user_id", profile.id)
        .maybeSingle();
      
      if (dbStaff) {
        staffRecord = dbStaff;
        setMyStaffRecord(dbStaff);
      } else {
        // 2. Try to find by email
        const { data: byEmail } = await supabase
          .from("staff")
          .select("id, full_name")
          .eq("email", profile.email)
          .maybeSingle();
        
        if (byEmail) {
          // Bind
          const { data: updated } = await supabase
            .from("staff")
            .update({ user_id: profile.id })
            .eq("id", byEmail.id)
            .select("id, full_name")
            .single();
          if (updated) {
            staffRecord = updated;
            setMyStaffRecord(updated);
          }
        } else {
          // 3. Insert fresh
          const { data: newStaff } = await supabase
            .from("staff")
            .insert({
              company_id: profile.company_id,
              user_id: profile.id,
              full_name: profile.full_name || profile.email.split("@")[0],
              email: profile.email,
              status: "active"
            })
            .select("id, full_name")
            .single();
          if (newStaff) {
            staffRecord = newStaff;
            setMyStaffRecord(newStaff);
          }
        }
      }
    }

    if (!staffRecord) {
      toast.error("You do not have a registered staff record in this workspace.");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        company_id: profile.company_id,
        staff_id: staffRecord.id,
        title: newTaskTitle.trim(),
        description: newTaskDesc.trim() || null,
        due_date: newTaskDueDate || null,
        status: "pending"
      })
      .select()
      .single();

    if (error) {
      toast.error("Failed to add task");
    } else {
      setMyTasks((prev) => [data as Task, ...prev]);
      setNewTaskTitle("");
      setNewTaskDesc("");
      setNewTaskDueDate("");
      setShowAddForm(false);
      toast.success("Task added successfully");
    }
  };

  const handleToggleTask = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    const { error } = await supabase
      .from("tasks")
      .update({ status: nextStatus })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update task");
    } else {
      setMyTasks((prev) => prev.map((t) => t.id === id ? { ...t, status: nextStatus } : t));
    }
  };

  const handleDeleteTask = async (id: string) => {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete task");
    } else {
      setMyTasks((prev) => prev.filter((t) => t.id !== id));
      toast.success("Task deleted");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const renderTaskAnalyticalDashboard = () => {
    return (
      <div className="rounded-[28px] border border-border/50 bg-card p-8 shadow-xl shadow-black/5 relative overflow-hidden mt-6">
        {/* Ambient neon backdrop */}
        <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-primary/5 blur-[50px] -mr-10 -mt-10 pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6 mb-6">
          <div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-primary/10 text-primary mb-2">
              <Sparkles className="h-3 w-3 animate-pulse" /> Live Analytics Engine
            </span>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ListTodo className="h-6 w-6 text-primary" /> Daily Tasks analytical dashboard
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Real-time tracking of staff task additions, status transitions, and completions.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span className="text-xs font-semibold text-muted-foreground">Syncing Live via Supabase Realtime</span>
          </div>
        </div>

        {/* Neon Metrics Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {/* Total Created */}
          <div className="rounded-2xl border border-border/40 bg-muted/20 p-5 relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-indigo-500" />
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Daily Tasks</div>
            <div className="text-3xl font-extrabold mt-2 text-foreground tracking-tight flex items-baseline gap-2">
              {companyTasks.length}
              <span className="text-xs font-normal text-muted-foreground">assigned</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Across all company staff
            </div>
          </div>

          {/* Completed Tasks */}
          <div className="rounded-2xl border border-border/40 bg-muted/20 p-5 relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-300">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Completed Tasks</div>
            <div className="text-3xl font-extrabold mt-2 text-emerald-500 tracking-tight flex items-baseline gap-2">
              {companyTasks.filter(t => t.status === "completed").length}
              <span className="text-xs font-normal text-muted-foreground">done</span>
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Actioned live
            </div>
          </div>

          {/* Pending Tasks */}
          <div className="rounded-2xl border border-border/40 bg-muted/20 p-5 relative overflow-hidden group hover:border-amber-500/30 transition-all duration-300">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-amber-500 to-orange-500" />
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Pending Tasks</div>
            <div className="text-3xl font-extrabold mt-2 text-amber-500 tracking-tight flex items-baseline gap-2">
              {companyTasks.filter(t => t.status === "pending").length}
              <span className="text-xs font-normal text-muted-foreground">in progress</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Awaiting staff update
            </div>
          </div>

          {/* Completion Rate */}
          <div className="rounded-2xl border border-border/40 bg-muted/20 p-5 relative overflow-hidden group hover:border-violet-500/30 transition-all duration-300">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-violet-500 to-fuchsia-500" />
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Completion Rate</div>
            <div className="text-3xl font-extrabold mt-2 text-violet-500 tracking-tight">
              {companyTasks.length 
                ? `${Math.round((companyTasks.filter(t => t.status === "completed").length / companyTasks.length) * 100)}%`
                : "0%"
              }
            </div>
            {/* Horizontal Progress Bar */}
            <div className="w-full bg-muted-foreground/10 rounded-full h-1.5 mt-3 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-violet-500 to-fuchsia-500 h-1.5 rounded-full transition-all duration-500" 
                style={{ 
                  width: companyTasks.length 
                    ? `${Math.round((companyTasks.filter(t => t.status === "completed").length / companyTasks.length) * 100)}%`
                    : "0%" 
                }} 
              />
            </div>
          </div>
        </div>

        {/* Split View: Staff Performance List & Dynamic Task Log */}
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Staff Task list (Columns: 3) */}
          <div className="lg:col-span-3 rounded-2xl border border-border/40 bg-card p-5 shadow-sm">
            <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-primary" /> Staff Performance Breakdown
            </h3>
            
            {Object.keys(staffById).length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">No staff profiles registered.</div>
            ) : (
              <div className="space-y-4">
                {Object.entries(staffById).map(([staffId, s]) => {
                  const staffTasks = companyTasks.filter(t => t.staff_id === staffId);
                  const completedCount = staffTasks.filter(t => t.status === "completed").length;
                  const pendingCount = staffTasks.filter(t => t.status === "pending").length;
                  const rate = staffTasks.length ? Math.round((completedCount / staffTasks.length) * 100) : 0;

                  return (
                    <div key={staffId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-muted/20 border border-border/30 hover:bg-muted/30 transition-all duration-200">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">{s.full_name}</div>
                        <div className="text-[10px] font-bold text-muted-foreground mt-0.5 uppercase tracking-wider">
                          {staffTasks.length} {staffTasks.length === 1 ? "task" : "tasks"} total
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        {/* Horizontal visual status meter */}
                        <div className="hidden sm:flex flex-col items-end">
                          <span className="text-xs font-extrabold text-foreground">{rate}% done</span>
                          <div className="w-24 bg-muted-foreground/10 rounded-full h-1 mt-1.5 overflow-hidden flex">
                            <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${rate}%` }} />
                            <div className="bg-amber-500 h-full transition-all duration-300" style={{ width: `${100 - rate}%` }} />
                          </div>
                        </div>

                        {/* Task state capsules */}
                        <div className="flex gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-500">
                            {completedCount} Done
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-500">
                            {pendingCount} Pending
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Task Feed (Columns: 2) */}
          <div className="lg:col-span-2 rounded-2xl border border-border/40 bg-card p-5 shadow-sm flex flex-col">
            <h3 className="text-sm font-bold text-foreground mb-4 flex items-center justify-between">
              <span className="flex items-center gap-1.5"><Activity className="h-4 w-4 text-violet-500" /> Live Task Feed</span>
              <span className="text-[10px] text-muted-foreground bg-muted border border-border/40 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">realtime</span>
            </h3>

            {companyTasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground my-auto">No tasks created yet.</div>
            ) : (
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {companyTasks.slice(0, 10).map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-muted/20 border border-border/30 hover:border-border/60 transition-all flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-foreground break-words">{t.title}</span>
                        <div className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                          By <span className="font-semibold text-primary">{staffById[t.staff_id]?.full_name ?? "Unknown"}</span>
                        </div>
                      </div>

                      {/* Bright Color Badges */}
                      {t.status === "completed" ? (
                        <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                          <Check className="h-2.5 w-2.5 stroke-[3]" /> Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-500 animate-pulse">
                          <Clock className="h-2.5 w-2.5" /> Pending
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // 1. SUPER ADMIN DASHBOARD
  // ==========================================
  if (primaryRole === "super_admin") {
    const handleOpenPlanModal = (org: Organization) => {
      setSelectedOrg(org);
      setModalForm({
        plan: org.plan || "free",
        billing_cycle: org.billing_cycle || "monthly",
        subscription_status: org.subscription_status || "active",
      });
      setShowPlanModal(true);
    };

    // Build a lookup map: company_id -> company name for the users tab
    const companyMap: Record<string, string> = {};
    organizations.forEach((o) => { companyMap[o.id] = o.name; });

    const tabButtonClass = (active: boolean) =>
      `relative px-5 py-2.5 text-sm font-bold rounded-full transition-all duration-200 ${
        active
          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
      }`;

    return (
      <>
        <PageHeader title="App Administration" subtitle="Global system statistics & organizations control center" />
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          
          {/* ── Stat Cards ── */}
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Total Organizations" value={globalStats.totalOrgs} icon={Building2} />
            <StatCard label="Registered Users" value={profiles.length} tone="info" icon={Users} />
            <StatCard label="Global Check-ins Today" value={globalStats.totalCheckinsToday} tone="success" icon={Activity} />
          </div>

          {/* ── Tab Bar ── */}
          <div className="flex items-center gap-2 p-1.5 rounded-full bg-muted/30 border border-border/40 w-fit">
            <button
              onClick={() => setSuperAdminTab("organizations")}
              className={tabButtonClass(superAdminTab === "organizations")}
            >
              <span className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Organizations</span>
            </button>
            <button
              onClick={() => setSuperAdminTab("users")}
              className={tabButtonClass(superAdminTab === "users")}
            >
              <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Registered Users</span>
            </button>
          </div>

          {/* ══════════════════════════════════════ */}
          {/*  ORGANIZATIONS TAB                     */}
          {/* ══════════════════════════════════════ */}
          {superAdminTab === "organizations" && (
            <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
              <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" /> Active Organizations
              </h2>
              {organizations.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No organizations registered yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/50 text-muted-foreground font-semibold">
                        <th className="py-3 px-4">Organization Name</th>
                        <th className="py-3 px-4">Plan</th>
                        <th className="py-3 px-4">Cycle</th>
                        <th className="py-3 px-4">Billing Status</th>
                        <th className="py-3 px-4">Provisioned</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {organizations.map((org) => {
                        const plan = org.plan || "free";
                        const cycle = org.billing_cycle || "monthly";
                        const status = org.subscription_status || "active";
                        
                        return (
                          <tr key={org.id} className="hover:bg-muted/30 transition-colors">
                            <td className="py-4 px-4 font-semibold text-foreground">
                              <div>{org.name}</div>
                              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">{org.id}</div>
                            </td>
                            <td className="py-4 px-4">
                              {plan === "free" && (
                                <span className="inline-flex rounded-full bg-slate-500/10 border border-slate-500/20 px-2.5 py-0.5 text-xs font-bold text-slate-500 capitalize">
                                  Free Starter
                                </span>
                              )}
                              {plan === "premium" && (
                                <span className="inline-flex rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-xs font-bold text-indigo-500 capitalize">
                                  Corporate Premium
                                </span>
                              )}
                              {plan === "advance" && (
                                <span className="inline-flex rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-500 capitalize">
                                  Advanced Plan
                                </span>
                              )}
                              {plan === "enterprise" && (
                                <span className="inline-flex rounded-full bg-rose-500/10 border border-rose-500/20 px-2.5 py-0.5 text-xs font-bold text-rose-500 capitalize">
                                  Enterprise
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 capitalize text-muted-foreground font-medium">
                              {plan === "free" ? "—" : cycle}
                            </td>
                            <td className="py-4 px-4">
                              {status === "active" && (
                                <span className="inline-flex rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-500 capitalize">
                                  Active
                                </span>
                              )}
                              {status === "trial" && (
                                <span className="inline-flex rounded-full bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-500 capitalize">
                                  Trial
                                </span>
                              )}
                              {status === "suspended" && (
                                <span className="inline-flex rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-500 capitalize">
                                  Suspended
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-muted-foreground">
                              {new Date(org.created_at).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleOpenPlanModal(org)}
                                  className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/25 transition-all"
                                >
                                  Manage Plan
                                </button>
                                <button
                                  onClick={() => handleDeleteCompany(org.id, org.name)}
                                  className="rounded-full bg-destructive/10 border border-destructive/20 p-1.5 text-destructive hover:bg-destructive/25 transition-all group"
                                  title="Delete Organization"
                                >
                                  <Trash2 className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════ */}
          {/*  REGISTERED USERS TAB                  */}
          {/* ══════════════════════════════════════ */}
          {superAdminTab === "users" && (
            <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
              <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> Registered User Accounts
              </h2>
              {profiles.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No user accounts registered yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/50 text-muted-foreground font-semibold">
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Bound Organization</th>
                        <th className="py-3 px-4">Joined</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {profiles.map((u: any) => {
                        const isSelf = u.id === profile?.id;
                        const orgName = u.company_id ? (companyMap[u.company_id] || "Unknown Org") : "—";
                        const initials = (u.full_name || u.email || "?").slice(0, 2).toUpperCase();

                        return (
                          <tr key={u.id} className={`transition-colors ${isSelf ? "bg-primary/[0.03]" : "hover:bg-muted/30"}`}>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-3">
                                {u.avatar_url ? (
                                  <img
                                    src={u.avatar_url}
                                    alt={u.full_name || "avatar"}
                                    className="h-9 w-9 rounded-full object-cover border-2 border-border/40"
                                  />
                                ) : (
                                  <div className="h-9 w-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                                    {initials}
                                  </div>
                                )}
                                <div>
                                  <div className="font-semibold text-foreground">
                                    {u.full_name || "Unnamed User"}
                                    {isSelf && (
                                      <span className="ml-2 inline-flex rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[9px] font-bold text-primary uppercase tracking-wider">You</span>
                                    )}
                                  </div>
                                  <div className="text-[10px] font-mono text-muted-foreground mt-0.5">{u.id}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                <span className="text-foreground">{u.email || "—"}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              {u.company_id ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-xs font-bold text-indigo-400">
                                  <Building2 className="h-3 w-3" /> {orgName}
                                </span>
                              ) : (
                                <span className="text-muted-foreground text-xs">No organization</span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-muted-foreground">
                              {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                            </td>
                            <td className="py-4 px-4 text-right">
                              {isSelf ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-muted/50 border border-border/40 px-3 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                  <Shield className="h-3 w-3" /> Protected
                                </span>
                              ) : (
                                <button
                                  onClick={() => handleDeleteUser(u.id, u.email || u.full_name || u.id)}
                                  className="rounded-full bg-destructive/10 border border-destructive/20 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/25 transition-all inline-flex items-center gap-1.5 group"
                                >
                                  <UserX className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" /> Delete Account
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Super Admin Plan Manager Modal */}
        {showPlanModal && selectedOrg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-border/60 bg-card p-6 md:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="text-xl font-bold tracking-tight mb-1 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" /> Manage SaaS Subscription
              </h3>
              <p className="text-xs text-muted-foreground mb-6">
                Configure plan tier, billing cycle and system status for <span className="font-semibold text-foreground">{selectedOrg.name}</span>.
              </p>

              <form onSubmit={handleSavePlan} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Subscription Plan</label>
                  <select
                    value={modalForm.plan}
                    onChange={(e) => setModalForm({ ...modalForm, plan: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors cursor-pointer text-foreground"
                  >
                    <option value="free">Free Starter Plan (Max 10 Staff)</option>
                    <option value="premium">Corporate Premium Plan (Max 50 Staff)</option>
                    <option value="advance">Advanced Plan (Max 200 Staff)</option>
                    <option value="enterprise">Enterprise Plan (Unlimited)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Billing Cycle</label>
                  <select
                    value={modalForm.billing_cycle}
                    onChange={(e) => setModalForm({ ...modalForm, billing_cycle: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors cursor-pointer text-foreground"
                  >
                    <option value="monthly">Billed Monthly</option>
                    <option value="yearly">Billed Yearly</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Subscription Status</label>
                  <select
                    value={modalForm.subscription_status}
                    onChange={(e) => setModalForm({ ...modalForm, subscription_status: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors cursor-pointer text-foreground"
                  >
                    <option value="active">Active (Full Credentials)</option>
                    <option value="trial">Trial Period</option>
                    <option value="suspended">Suspended (Access Revoked)</option>
                  </select>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPlanModal(false)}
                    className="flex-1 rounded-full border border-border py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPlan}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    {savingPlan ? "Saving Plan…" : "Save Plan Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </>
    );
  }

  // ==========================================
  // 2. ORGANIZATION ADMIN DASHBOARD
  // ==========================================
  if (primaryRole === "admin") {
    const checkedIn = new Set(today.filter((c) => c.type === "in").map((c) => c.staff_id)).size;
    const late = today.filter((c) => c.status === "late").length;
    const absent = Math.max(staffCount - checkedIn, 0);
    const onTime = today.filter((c) => c.status === "on_time").length;

    return (
      <>
        <PageHeader title="Organization Workspace" subtitle="Complete team overview and company management" />
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          
          {/* Warning banner for pending reviews */}
          {pendingReviewsCount > 0 && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-[20px] p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-destructive/15 p-2 rounded-xl">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-destructive" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-destructive">Suspicious Check-ins Flagged</h4>
                  <p className="text-xs text-muted-foreground">The AI identity matching system flagged {pendingReviewsCount} attempts for low face similarity match.</p>
                </div>
              </div>
              <Link 
                to="/hr-reviews" 
                className="flex items-center gap-1.5 rounded-full bg-destructive text-destructive-foreground px-4 py-2 text-xs font-bold shadow-md hover:bg-destructive/90 hover:scale-[1.02] transition-all"
              >
                Launch Verification Review <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Total Staff" value={staffCount} icon={Users} />
            <StatCard label="Checked in Today" value={checkedIn} tone="success" icon={UserCheck} />
            <StatCard label="Late Arrivals Today" value={late} tone="warning" icon={Clock} />
            <StatCard label="On Leave Today" value={onLeaveCount} tone="info" icon={Calendar} />
            <StatCard label="Absent Today" value={absent} tone="danger" icon={AlertCircle} />
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
              <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" /> Live Activity Feed
              </h2>
              {today.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">No check-ins yet today.</div>
              ) : (
                <ul className="divide-y divide-border/40">
                  {today.slice(0, 8).map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-3.5 text-sm">
                      <div className="flex items-center gap-3">
                        <StatusPill status={c.type} />
                        <span className="font-semibold text-foreground">{staffById[c.staff_id]?.full_name ?? "Unknown"}</span>
                        <StatusPill status={c.status} />
                      </div>
                      <span className="text-muted-foreground">{fmtDateTime(c.occurred_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5 flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-violet-500" /> AI Insights
                </h2>
                <div className="space-y-4">
                  <div className="rounded-2xl bg-muted/40 p-4 border border-border/30">
                    <div className="text-xs text-muted-foreground font-semibold">Today's Punctuality</div>
                    <div className="text-2xl font-bold mt-1 text-primary">
                      {today.length ? `${Math.round((onTime / today.length) * 100)}%` : "—"}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">Percentage of on-time arrivals vs late check-ins.</p>
                  </div>

                  <div className="rounded-2xl bg-muted/40 p-4 border border-border/30">
                    <div className="text-xs text-muted-foreground font-semibold">Verification Audit Status</div>
                    <div className="text-sm font-semibold mt-2 text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-success" /> 100% Secure Flow Active
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">Facial verification & liveness audits are fully deployed on check-in gates.</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50 mt-6 grid grid-cols-2 gap-2">
                <Link to="/staff" className="flex items-center justify-center gap-1.5 rounded-xl border border-border/60 py-2.5 text-xs font-semibold hover:bg-muted/50 transition-colors">
                  Manage Staff
                </Link>
                <Link to="/settings/telegram" className="flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground py-2.5 text-xs font-semibold hover:opacity-90 transition-colors">
                  Setup Alerts
                </Link>
              </div>
            </div>
          </div>
          {renderTaskAnalyticalDashboard()}
        </div>
      </>
    );
  }

  // ==========================================
  // 3. HR DASHBOARD
  // ==========================================
  if (primaryRole === "hr") {
    const checkedIn = new Set(today.filter((c) => c.type === "in").map((c) => c.staff_id)).size;
    const late = today.filter((c) => c.status === "late").length;
    const onTime = today.filter((c) => c.status === "on_time").length;

    return (
      <>
        <PageHeader title="HR Management Suite" subtitle="Track staff check-ins, punctuality metrics, and face matching audits" />
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          
          {/* Identity Reviews Callout */}
          {pendingReviewsCount > 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-[20px] p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-destructive">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <div>
                  <h4 className="font-bold text-sm">Action Needed: Verification Queue</h4>
                  <p className="text-xs text-destructive-foreground">The AI identity matching system flagged {pendingReviewsCount} attempts for low similarity matches. Please visually inspect these captures.</p>
                </div>
              </div>
              <Link 
                to="/hr-reviews" 
                className="flex items-center gap-1.5 rounded-full bg-destructive text-destructive-foreground px-4 py-2 text-xs font-bold shadow-md hover:bg-destructive/95 hover:scale-[1.02] transition-all"
              >
                Launch Verification Review <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Checked In" value={checkedIn} tone="success" icon={UserCheck} />
            <StatCard label="Late Check-ins" value={late} tone="warning" icon={Clock} />
            <StatCard label="On Leave Today" value={onLeaveCount} tone="info" icon={Calendar} />
            <StatCard label="Pending AI Reviews" value={pendingReviewsCount} tone={pendingReviewsCount > 0 ? "danger" : "default"} icon={ShieldAlert} />
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
              <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" /> Live Check-in Monitor
              </h2>
              {today.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">No check-ins yet today.</div>
              ) : (
                <ul className="divide-y divide-border/40">
                  {today.slice(0, 10).map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <StatusPill status={c.type} />
                        <span className="font-semibold text-foreground">{staffById[c.staff_id]?.full_name ?? "Unknown"}</span>
                        <StatusPill status={c.status} />
                      </div>
                      <span className="text-muted-foreground">{fmtDateTime(c.occurred_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5 flex flex-col justify-between">
              <div>
                <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-violet-500" /> Punctuality Insights
                </h2>
                <div className="space-y-4">
                  <div className="rounded-2xl bg-muted/40 p-4 border border-border/30">
                    <div className="text-xs text-muted-foreground font-semibold">On-time Rate Today</div>
                    <div className="text-2xl font-bold mt-1 text-primary">
                      {today.length ? `${Math.round((onTime / today.length) * 100)}%` : "—"}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-muted/40 p-4 border border-border/30">
                    <div className="text-xs text-muted-foreground font-semibold">Total Verified Check-ins</div>
                    <div className="text-2xl font-bold mt-1 text-success">
                      {today.filter(t => t.status !== 'pending_review').length}
                    </div>
                  </div>
                </div>
              </div>
              
              <Link to="/reports" className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-primary text-primary-foreground py-3 text-xs font-semibold hover:opacity-90 transition-colors mt-6">
                Generate Attendance Reports <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
          {renderTaskAnalyticalDashboard()}
        </div>
      </>
    );
  }

  // ==========================================
  // 4. USER / STAFF DASHBOARD
  // ==========================================
  return (
    <>
      <PageHeader 
        title={`Welcome, ${myStaffRecord?.full_name ?? profile?.email}`} 
        subtitle="Manage your personal check-ins and structured task to-dos" 
      />
      <div className="p-8 space-y-8 max-w-7xl mx-auto">
        
        {/* Dynamic Personal Header Grid */}
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Pending Tasks Today" value={myTasks.filter(t => t.status === 'pending').length} />
          <StatCard label="Completed Tasks Today" value={myTasks.filter(t => t.status === 'completed').length} tone="success" />
          <StatCard label="My Recent Logs" value={myCheckIns.length} tone="default" />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* DAILY TASK MANAGEMENT (TO-DO) */}
          <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5 flex flex-col justify-between min-h-[460px]">
            <div>
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                  <ListTodo className="h-5 w-5 text-primary" /> Daily Task Hub
                </h2>
                <span className="text-[10px] uppercase font-bold tracking-wider bg-primary/10 text-primary px-2.5 py-1 rounded-full border border-primary/20">
                  Workspace Active
                </span>
              </div>

              {/* Real-time Progress Bar */}
              {myTasks.length > 0 && (
                <div className="space-y-1.5 mb-4 bg-muted/10 p-3 rounded-2xl border border-border/20">
                  <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                    <span>Daily Progress</span>
                    <span className="text-primary font-bold">
                      {Math.round((myTasks.filter(t => t.status === 'completed').length / myTasks.length) * 100)}% 
                      ({myTasks.filter(t => t.status === 'completed').length}/{myTasks.length})
                    </span>
                  </div>
                  <div className="h-2 w-full bg-muted/60 rounded-full overflow-hidden border border-border/30">
                    <div 
                      className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-500" 
                      style={{ width: `${Math.round((myTasks.filter(t => t.status === 'completed').length / myTasks.length) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Premium Expandable Form */}
              <div className="mb-4">
                {!showAddForm ? (
                  <button 
                    onClick={() => setShowAddForm(true)} 
                    className="w-full flex items-center justify-center gap-1.5 rounded-2xl bg-primary/10 border border-primary/20 py-3 text-xs font-bold text-primary hover:bg-primary/20 transition-all hover:scale-[1.005] active:scale-[0.99]"
                  >
                    <Plus className="h-3.5 w-3.5 animate-pulse" /> Create New Task Card
                  </button>
                ) : (
                  <form onSubmit={handleAddTask} className="space-y-3 p-4 bg-muted/20 border border-border/30 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex justify-between items-center pb-2 border-b border-border/40">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-primary" /> Task Configuration
                      </span>
                      <button 
                        type="button" 
                        onClick={() => setShowAddForm(false)} 
                        className="text-[10px] font-bold text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      <input 
                        required
                        placeholder="What needs to be done?..."
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        className="w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 text-xs font-semibold focus:border-primary/50 outline-none transition-colors"
                      />
                      <textarea 
                        placeholder="Add additional notes or details (optional)..."
                        value={newTaskDesc}
                        onChange={(e) => setNewTaskDesc(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 text-xs focus:border-primary/50 outline-none transition-colors resize-none"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] uppercase font-bold text-muted-foreground ml-1 mb-1 block">Due Date</label>
                          <input 
                            type="date"
                            value={newTaskDueDate}
                            onChange={(e) => setNewTaskDueDate(e.target.value)}
                            className="w-full rounded-xl border border-border/50 bg-background px-3 py-1.5 text-xs focus:border-primary/50 outline-none transition-colors text-muted-foreground"
                          />
                        </div>
                        <div className="flex items-end">
                          <button type="submit" className="w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground shadow-md hover:opacity-90 transition-all">
                            Save Card
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                )}
              </div>

              {/* Segmented Filter Control */}
              {myTasks.length > 0 && (
                <div className="flex gap-1.5 p-1 bg-muted/30 border border-border/40 rounded-xl mb-4">
                  {(["all", "pending", "completed"] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setTaskFilter(filter)}
                      className={`flex-1 rounded-lg py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all ${
                        taskFilter === filter 
                          ? "bg-background text-primary shadow-sm border border-border/40" 
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              )}

              {/* Task Cards Grid */}
              {myTasks.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground text-sm border border-dashed border-border/60 rounded-2xl bg-muted/5">
                  <CheckCircle2 className="h-10 w-10 text-primary/30 mx-auto mb-3" />
                  <p className="font-semibold text-foreground/80">No task cards setup yet</p>
                  <p className="text-xs text-muted-foreground/60 max-w-[200px] mx-auto mt-1">Tap create above to add a structured todo item.</p>
                </div>
              ) : myTasks.filter(t => {
                  if (taskFilter === "pending") return t.status === "pending";
                  if (taskFilter === "completed") return t.status === "completed";
                  return true;
                }).length === 0 ? (
                <div className="text-center py-10 text-muted-foreground text-xs">
                  No {taskFilter} tasks found.
                </div>
              ) : (
                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {myTasks
                    .filter(t => {
                      if (taskFilter === "pending") return t.status === "pending";
                      if (taskFilter === "completed") return t.status === "completed";
                      return true;
                    })
                    .map((task) => {
                      const isCompleted = task.status === "completed";
                      return (
                        <div 
                          key={task.id} 
                          className={`relative group rounded-2xl border transition-all duration-300 p-4 shadow-sm flex items-start gap-3 bg-gradient-to-br ${
                            isCompleted 
                              ? "from-muted/20 to-muted/40 border-border/40 opacity-75" 
                              : "from-card to-card border-border/60 hover:border-primary/30 hover:shadow-md hover:translate-y-[-1px]"
                          }`}
                        >
                          {/* Visual Side Indicator Bar */}
                          <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl ${isCompleted ? 'bg-emerald-500' : 'bg-primary'}`} />

                          {/* Custom Animated Checkbox */}
                          <button 
                            type="button"
                            onClick={() => handleToggleTask(task.id, task.status)}
                            className={`h-5 w-5 rounded-full border shrink-0 flex items-center justify-center transition-all ${
                              isCompleted 
                                ? "bg-emerald-500 border-emerald-500 text-white" 
                                : "border-border/80 hover:border-primary bg-background text-transparent"
                            }`}
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </button>

                          {/* Task Content */}
                          <div className="flex-1 min-w-0 pr-6">
                            <h3 className={`text-xs font-bold leading-tight ${isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className={`text-[10px] leading-relaxed mt-1 ${isCompleted ? "text-muted-foreground/60" : "text-muted-foreground"}`}>
                                {task.description}
                              </p>
                            )}
                            {task.due_date && (
                              <div className="flex items-center gap-1.5 mt-2 text-[9px] font-semibold text-primary/80 bg-primary/5 border border-primary/10 rounded-full px-2 py-0.5 w-fit">
                                <Calendar className="h-3 w-3" />
                                <span>Due {new Date(task.due_date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                              </div>
                            )}
                          </div>

                          {/* Hover Delete Action Button */}
                          <button 
                            onClick={() => handleDeleteTask(task.id)} 
                            className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-2 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 hover:scale-105 active:scale-95 transition-all duration-200"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
            
            <div className="border-t border-border/40 pt-4 mt-6 flex justify-between items-center text-[10px] font-bold text-muted-foreground/80">
              <span>{myTasks.filter(t => t.status === 'completed').length} of {myTasks.length} tasks completed</span>
              <button 
                onClick={() => {
                  const completed = myTasks.filter(t => t.status === 'completed');
                  completed.forEach(t => handleDeleteTask(t.id));
                }}
                className="hover:text-destructive transition-colors uppercase tracking-wider"
              >
                Clear completed
              </button>
            </div>
          </div>

          {/* PERSONAL CHECK-IN HISTORY */}
          <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5 flex flex-col">
            <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> My Recent Check-ins
            </h2>
            {myCheckIns.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">No recent check-ins recorded.</div>
            ) : (
              <ul className="divide-y divide-border/40 overflow-y-auto max-h-[360px] pr-1">
                {myCheckIns.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <StatusPill status={c.type} />
                      <StatusPill status={c.status} />
                    </div>
                    <span className="text-muted-foreground font-medium">{fmtDateTime(c.occurred_at)}</span>
                  </li>
                ))}
              </ul>
            )}
            
            <Link to="/check-in" className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-primary text-primary-foreground py-3 text-xs font-semibold hover:opacity-90 transition-colors mt-auto pt-4">
              Punch Check-in / Out <Plus className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
