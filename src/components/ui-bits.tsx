import { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b bg-card px-8 py-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "default", icon: Icon }: { label: string; value: string | number; hint?: string; tone?: "default" | "success" | "warning" | "danger" | "info"; icon?: any }) {
  const toneClass = {
    default: "text-foreground",
    success: "text-[color:var(--success)]",
    warning: "text-[color:var(--warning)]",
    danger: "text-destructive",
    info: "text-primary",
  }[tone];
  return (
    <div className="rounded-[24px] border border-border/50 bg-card p-5 relative overflow-hidden shadow-lg shadow-black/5">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={`mt-2 text-3xl font-bold tracking-tight ${toneClass}`}>{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {Icon && (
          <div className="p-2.5 rounded-xl bg-muted/50 border border-border/40 text-muted-foreground">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    on_time: "bg-[color:var(--success)]/15 text-[color:var(--success)]",
    late: "bg-[color:var(--warning)]/15 text-[color:var(--warning)]",
    absent: "bg-destructive/15 text-destructive",
    early: "bg-primary/15 text-primary",
    in: "bg-[color:var(--success)]/15 text-[color:var(--success)]",
    out: "bg-muted text-muted-foreground",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? "bg-muted text-muted-foreground"}`}>{status.replace("_", " ")}</span>;
}
