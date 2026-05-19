import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Activity, Bell, BarChart3, MapPin, Sparkles, ShieldCheck, Fingerprint, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")(
  { component: Landing }
);

const features = [
  {
    icon: Fingerprint,
    title: "AI Selfie Verification",
    body: "Every check-in requires a live selfie matched against the registered profile photo using facial recognition AI.",
    gradient: "from-violet-500/20 to-indigo-500/20",
    iconColor: "text-violet-500",
  },
  {
    icon: Bell,
    title: "Real-time Telegram Alerts",
    body: "Every check-in pings your HR group with name, department, GPS location, and live snapshot.",
    gradient: "from-blue-500/20 to-cyan-500/20",
    iconColor: "text-blue-500",
  },
  {
    icon: BarChart3,
    title: "Automated Reports",
    body: "Monthly attendance, late arrivals, absences. PDF + Excel, sent directly to your Telegram.",
    gradient: "from-emerald-500/20 to-teal-500/20",
    iconColor: "text-emerald-500",
  },
  {
    icon: MapPin,
    title: "Live GPS Monitoring",
    body: "Heatmap of check-ins, live activity feed, and location map of all active staff in real time.",
    gradient: "from-orange-500/20 to-amber-500/20",
    iconColor: "text-orange-500",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Fraud Detection",
    body: "Detect duplicate attempts, fake GPS, reused photos, camera spoofing, and suspicious device changes.",
    gradient: "from-rose-500/20 to-pink-500/20",
    iconColor: "text-rose-500",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Insights",
    body: "Punctuality scores, trend charts, department rankings, anomaly detection — all powered by intelligent analytics.",
    gradient: "from-purple-500/20 to-fuchsia-500/20",
    iconColor: "text-purple-500",
  },
];

function Landing() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Navigate to="/dashboard" />;

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl bg-background/80 sticky top-0 z-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">SimplePSM</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Sign in
            </Link>
            <Link
              to="/signup"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-6 pt-24 pb-16">
        {/* Background gradient orbs */}
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-primary/10 blur-[100px]" />
        <div className="absolute -top-10 right-10 h-56 w-56 rounded-full bg-violet-500/10 blur-[80px]" />

        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/20">
            <Sparkles className="h-3.5 w-3.5" /> AI-Powered Attendance Verification
          </span>
          <h1 className="mt-8 text-5xl font-extrabold tracking-tight leading-[1.1] md:text-6xl">
            Secure attendance with{" "}
            <span className="bg-gradient-to-r from-primary via-violet-500 to-primary bg-clip-text text-transparent">
              AI identity matching
            </span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-2xl">
            Real-time check-ins with GPS, live selfie capture, AI facial verification, and instant Telegram alerts — the most reliable workforce verification system for modern businesses.
          </p>
          <div className="mt-10 flex gap-4">
            <Link
              to="/signup"
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/25 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95"
            >
              Start free
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center rounded-full border border-border/60 bg-card px-7 py-3.5 text-sm font-semibold hover:bg-muted/50 transition-all"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Verification badge */}
        <div className="mt-16 flex items-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
            GPS Verification
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
            Live Selfie Capture
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
            AI Facial Matching
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
            Telegram Alerts
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything you need for{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              trusted attendance
            </span>
          </h2>
          <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
            SimplePSM combines four layers of verification into one seamless platform, making attendance fraud virtually impossible.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative rounded-[24px] border border-border/50 bg-card p-7 shadow-sm hover:shadow-xl hover:shadow-black/5 transition-all duration-300 hover:-translate-y-1"
            >
              <div className={`inline-flex rounded-2xl bg-gradient-to-br ${f.gradient} p-3`}>
                <f.icon className={`h-6 w-6 ${f.iconColor}`} />
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="relative rounded-[32px] bg-gradient-to-br from-primary/10 via-violet-500/10 to-primary/5 border border-primary/10 p-12 md:p-16 text-center overflow-hidden">
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-primary/10 blur-[60px]" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-violet-500/10 blur-[60px]" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight">
              Ready to eliminate attendance fraud?
            </h2>
            <p className="mt-4 text-muted-foreground max-w-md mx-auto">
              Join businesses that trust SimplePSM for real-time, AI-verified workforce management.
            </p>
            <Link
              to="/signup"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/25 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95"
            >
              Get started for free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="mx-auto max-w-6xl px-6 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <span className="font-medium">SimplePSM</span>
          </div>
          <span>© {new Date().getFullYear()} SimplePSM. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
