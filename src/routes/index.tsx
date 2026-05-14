import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Activity, Bell, BarChart3, MapPin, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Navigate to="/dashboard" />;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground"><Activity className="h-5 w-5" /></div>
            <span className="font-semibold">Pulse</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
            <Link to="/signup" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">Get started</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
            <Sparkles className="h-3 w-3" /> Telegram-native HR ops
          </span>
          <h1 className="mt-6 text-5xl font-bold tracking-tight">Attendance that pings the right people, instantly.</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Real-time check-ins with GPS and snapshot, automated daily summaries and monthly HR reports — all delivered to your Telegram groups.
          </p>
          <div className="mt-8 flex gap-3">
            <Link to="/signup" className="rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground hover:opacity-90">Start free</Link>
            <Link to="/login" className="rounded-md border px-5 py-3 text-sm font-medium hover:bg-accent">Sign in</Link>
          </div>
        </div>

        <div className="mt-20 grid gap-6 md:grid-cols-3">
          {[
            { icon: Bell, title: "Real-time Telegram alerts", body: "Every check-in pings your HR group with name, department, GPS, and snapshot." },
            { icon: BarChart3, title: "Automated reports", body: "Monthly attendance, late arrivals, absences. PDF + Excel, sent to Telegram." },
            { icon: MapPin, title: "Live monitoring", body: "Heatmap of check-ins, live activity feed, and location map of active staff." },
          ].map((f) => (
            <div key={f.title} className="rounded-lg border bg-card p-6">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
