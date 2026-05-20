import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useState, useEffect } from "react";
import { 
  Activity, Bell, BarChart3, MapPin, Sparkles, ShieldCheck, Fingerprint, ArrowRight, 
  Smartphone, CheckCircle2, MessageSquare, ShieldAlert, Sparkle, RefreshCw, Send, Check, Play, BookOpen,
  Database, Server, Cpu
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/")({ 
  component: Landing 
});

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
  const [activeTab, setActiveTab] = useState<"admin" | "hr" | "staff">("admin");
  
  // Simulator State
  const [simStep, setSimStep] = useState(1);
  const [simProgress, setSimProgress] = useState(0);
  const [simMatchScore, setSimMatchScore] = useState(0);
  const [simGeoActive, setSimGeoActive] = useState(false);
  const [simTelegramAlert, setSimTelegramAlert] = useState(false);

  useEffect(() => {
    if (loading || session) return;
    
    // Automatically reset/cycle simulator when finished
    if (simStep === 5) {
      const timer = setTimeout(() => {
        setSimStep(1);
        setSimProgress(0);
        setSimMatchScore(0);
        setSimGeoActive(false);
        setSimTelegramAlert(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [simStep, loading, session]);

  // Run Simulator Progression
  const runNextStep = () => {
    if (simStep === 1) {
      setSimStep(2);
      // Simulate scanning animation
      let count = 0;
      const scanInterval = setInterval(() => {
        count += 5;
        setSimProgress(count);
        if (count >= 100) {
          clearInterval(scanInterval);
          // Load similarity score
          let score = 0;
          const scoreInterval = setInterval(() => {
            score += 3.3;
            if (score >= 98.6) {
              setSimMatchScore(98.6);
              clearInterval(scoreInterval);
              // Procced to GPS check
              setTimeout(() => {
                setSimStep(3);
                setSimGeoActive(true);
                // Proceed to Telegram alert
                setTimeout(() => {
                  setSimStep(4);
                  setSimTelegramAlert(true);
                  // Succeed
                  setTimeout(() => {
                    setSimStep(5);
                  }, 2500);
                }, 2000);
              }, 1200);
            } else {
              setSimMatchScore(Number(score.toFixed(1)));
            }
          }, 30);
        }
      }, 40);
    }
  };

  if (loading) return null;
  if (session) return <Navigate to="/dashboard" />;

  return (
    <div className="min-h-screen bg-background overflow-hidden relative">
      {/* Dynamic Animated Laser Lines in background */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-[0.02] z-0">
        <div className="absolute left-[15%] top-0 bottom-0 w-[1px] bg-primary animate-pulse" />
        <div className="absolute left-[50%] top-0 bottom-0 w-[1px] bg-violet-500 animate-pulse delay-75" />
        <div className="absolute left-[85%] top-0 bottom-0 w-[1px] bg-primary animate-pulse delay-150" />
      </div>

      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl bg-background/80 sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">SimplePSM</span>
          </div>

          {/* Centralized menu options */}
          <nav className="hidden md:flex items-center gap-6">
            <a href="#features" className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider">
              Features
            </a>
            <a href="#simulator" className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider">
              How It Works
            </a>
            <a href="#personas" className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider">
              Workflows
            </a>
            <a href="#pricing" className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider">
              Pricing
            </a>
            <Link to="/docs" className="text-xs font-bold text-primary hover:opacity-90 transition-colors uppercase tracking-wider flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" /> Documentation
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider px-3">
              Sign in
            </Link>
            <Link
              to="/signup"
              className="rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero with interactive phone simulator */}
      <section className="relative mx-auto max-w-7xl px-6 pt-16 pb-20 z-10">
        {/* Background gradient orbs */}
        <div className="absolute -top-20 -left-20 h-[380px] w-[380px] rounded-full bg-primary/10 blur-[130px] -z-10" />
        <div className="absolute top-1/3 right-10 h-[300px] w-[300px] rounded-full bg-violet-500/10 blur-[100px] -z-10" />

        <div className="grid gap-12 lg:grid-cols-12 items-center">
          
          {/* Hero Left Content */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-extrabold text-primary ring-1 ring-primary/20 animate-pulse">
              <Sparkle className="h-3.5 w-3.5" /> 100% Reliable Workforce Verification
            </span>
            <h1 className="text-4xl font-black tracking-tight leading-[1.05] sm:text-5xl md:text-6xl text-foreground">
              Empower Trust With{" "}
              <span className="bg-gradient-to-r from-primary via-violet-500 to-indigo-500 bg-clip-text text-transparent">
                AI Selfie Attendance
              </span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
              Real-time checks with satellite GPS, automated similarity matching, anti-spoof camera verification, and instant notifications pushed directly to your team's Telegram. Secure, transparent, and built to scale.
            </p>
            
            <div className="flex flex-wrap gap-4 pt-4">
              <Link
                to="/signup"
                className="group inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-xs font-bold text-primary-foreground shadow-xl shadow-primary/25 hover:opacity-95 transition-all hover:scale-[1.02] active:scale-95"
              >
                Launch Your Workspace
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/docs"
                className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-8 py-3.5 text-xs font-bold hover:bg-muted/50 transition-all"
              >
                Read Setup Guide <BookOpen className="h-4 w-4 text-muted-foreground" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-border/50 max-w-lg">
              <div>
                <div className="text-2xl font-black text-foreground">100%</div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mt-0.5">GPS Verification</div>
              </div>
              <div>
                <div className="text-2xl font-black text-foreground">99.8%</div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mt-0.5">AI Similarity Accuracy</div>
              </div>
              <div>
                <div className="text-2xl font-black text-foreground">&lt; 0.5s</div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mt-0.5">Telegram Alert Sync</div>
              </div>
            </div>
          </div>

          {/* Hero Right: Interactive Mobile Check-in Simulator */}
          <div id="simulator" className="lg:col-span-5 flex justify-center relative">
            
            {/* Glowing background ring */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-primary/20 blur-[80px] -z-10 animate-pulse" />

            <div className="w-[280px] h-[540px] rounded-[48px] border-[8px] border-card bg-background shadow-2xl relative overflow-hidden flex flex-col justify-between p-4 z-10 border-slate-900 ring-4 ring-border/20">
              
              {/* iPhone Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-slate-900 rounded-b-2xl z-30 flex items-center justify-center">
                <div className="h-1.5 w-1.5 rounded-full bg-slate-800 mr-2" />
                <div className="h-1 w-8 rounded bg-slate-800" />
              </div>

              {/* Status Header */}
              <div className="flex justify-between items-center text-[9px] font-bold text-muted-foreground pt-1 z-20">
                <span>09:41 AM</span>
                <span className="flex items-center gap-1.5 text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> GPS Secure
                </span>
              </div>

              {/* Telegram Alert Popup Slide-In */}
              {simTelegramAlert && (
                <div className="absolute top-7 left-3 right-3 rounded-2xl bg-slate-900/90 text-white p-2.5 z-40 border border-white/10 shadow-lg text-[9px] animate-in slide-in-from-top duration-300 backdrop-blur-md">
                  <div className="flex justify-between items-center mb-1 text-sky-400 font-extrabold">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-2.5 w-2.5 text-sky-400" /> SimplePSM Bot
                    </span>
                    <span className="text-[7px] text-white/50">now</span>
                  </div>
                  <div className="font-bold text-white flex items-center gap-1">
                    <Check className="h-3 w-3 text-emerald-500 stroke-[3]" /> Punch-In Verified: John Doe
                  </div>
                  <div className="text-white/80 mt-0.5">Similarity match: 98.6% (GPS perimeter safe)</div>
                </div>
              )}

              {/* Main App Content Viewport */}
              <div className="flex-1 flex flex-col justify-center items-center py-6 relative z-10">
                
                {/* STEP 1: CAM FEED DISPLAY */}
                {simStep === 1 && (
                  <div className="w-full flex flex-col items-center justify-center space-y-4">
                    <div className="relative w-36 h-36 rounded-full border border-dashed border-primary/60 flex items-center justify-center overflow-hidden bg-muted/20">
                      <div className="absolute inset-0 bg-gradient-to-t from-primary/10 to-transparent animate-pulse" />
                      <Fingerprint className="h-12 w-12 text-primary animate-pulse" />
                      {/* Viewfinder overlay contours */}
                      <div className="absolute top-2 left-2 border-t-2 border-l-2 border-primary w-4 h-4 rounded-tl-lg" />
                      <div className="absolute top-2 right-2 border-t-2 border-r-2 border-primary w-4 h-4 rounded-tr-lg" />
                      <div className="absolute bottom-2 left-2 border-b-2 border-l-2 border-primary w-4 h-4 rounded-bl-lg" />
                      <div className="absolute bottom-2 right-2 border-b-2 border-r-2 border-primary w-4 h-4 rounded-br-lg" />
                    </div>
                    <div className="text-center">
                      <h4 className="font-extrabold text-xs">Verify AI Identity</h4>
                      <p className="text-[9px] text-muted-foreground mt-1 max-w-[160px] mx-auto">Position your face in the box frame for real-time authentication audit.</p>
                    </div>
                    <button 
                      onClick={runNextStep}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[10px] font-bold text-primary-foreground shadow-md hover:scale-102 active:scale-98 transition-all animate-bounce"
                    >
                      <Play className="h-3 w-3 fill-current" /> Tap to Punch In
                    </button>
                  </div>
                )}

                {/* STEP 2: SCANNING LIVE SIMILARITY */}
                {simStep === 2 && (
                  <div className="w-full flex flex-col items-center justify-center space-y-4">
                    <div className="relative w-36 h-36 rounded-full border-2 border-primary/50 overflow-hidden bg-slate-950 flex items-center justify-center">
                      {/* Laser Bar */}
                      <div 
                        className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-violet-500 to-transparent shadow-lg shadow-violet-500 z-20"
                        style={{ 
                          top: `${simProgress}%`,
                          transition: "top 40ms linear"
                        }}
                      />
                      <Fingerprint className="h-10 w-10 text-primary opacity-60" />
                      
                      {/* Sim Score Indicator */}
                      <div className="absolute bottom-2 bg-slate-900/90 border border-white/10 rounded-full px-2.5 py-0.5 text-[10px] font-black text-violet-400 font-mono z-30">
                        {simMatchScore}% Similarity
                      </div>
                    </div>
                    <div className="text-center">
                      <h4 className="font-extrabold text-xs text-violet-400">AI Scanning Match…</h4>
                      <div className="w-32 h-1.5 bg-muted rounded-full overflow-hidden mt-2 mx-auto border border-border/20">
                        <div className="h-full bg-violet-500 transition-all duration-75" style={{ width: `${simProgress}%` }} />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: GPS AND PERIMETER GEOLOCATION */}
                {simStep === 3 && (
                  <div className="w-full flex flex-col items-center justify-center space-y-4">
                    <div className="relative w-36 h-36 rounded-full border-2 border-emerald-500/30 flex items-center justify-center overflow-hidden bg-emerald-500/5">
                      
                      {/* Radar Sweeper */}
                      <div className="absolute w-28 h-28 border border-emerald-500/30 rounded-full animate-ping" />
                      
                      <MapPin className="h-10 w-10 text-emerald-500 z-10" />
                      
                      <div className="absolute bottom-2 bg-slate-900/90 border border-white/10 rounded-full px-2 py-0.5 text-[8px] font-bold text-emerald-400 font-mono z-30">
                        Accuracy: 3.4m (Safe)
                      </div>
                    </div>
                    <div className="text-center">
                      <h4 className="font-extrabold text-xs text-emerald-500">Checking Geolocation</h4>
                      <p className="text-[8px] text-muted-foreground mt-1 font-semibold font-mono">Lat: 37.422 | Lng: -122.084</p>
                    </div>
                  </div>
                )}

                {/* STEP 4 & 5: SUCCESS TELEGRAM HANDSHAKE */}
                {(simStep === 4 || simStep === 5) && (
                  <div className="w-full flex flex-col items-center justify-center space-y-4 animate-in zoom-in-95 duration-200">
                    <div className="relative w-36 h-36 rounded-full border border-emerald-500 bg-emerald-500/10 flex flex-col items-center justify-center text-emerald-500">
                      <CheckCircle2 className="h-14 w-14 animate-bounce" />
                      <div className="text-[8px] uppercase tracking-wider font-extrabold bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/20 mt-1">
                        Punched Success
                      </div>
                    </div>
                    <div className="text-center">
                      <h4 className="font-extrabold text-xs text-emerald-500">Alert Dispatched</h4>
                      <p className="text-[9px] text-muted-foreground mt-1 max-w-[160px] mx-auto">Telegram webhook complete. Returning to gate screen.</p>
                    </div>
                  </div>
                )}

              </div>

              {/* Phone Footer indicator */}
              <div className="w-20 h-1 bg-slate-900 rounded-full mx-auto self-end mt-2" />
            </div>

          </div>
        </div>
      </section>


      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24 z-10 relative">
        <div className="text-center mb-16">
          <span className="text-[10px] uppercase font-bold tracking-wider bg-violet-500/10 text-violet-500 px-3 py-1 rounded-full border border-violet-500/20">
            Platform Capabilities
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-3 sm:text-4xl text-foreground">
            Robust Security For{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              No-Cheat Attendance
            </span>
          </h2>
          <p className="mt-4 text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            SimplePSM merges deep facial recognition similarity checks, accurate satellite perimeter audits, and real-time alerts into one unified console.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative rounded-[28px] border border-border/50 bg-card p-8 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/20"
            >
              <div className={`inline-flex rounded-2xl bg-gradient-to-br ${f.gradient} p-3`}>
                <f.icon className={`h-6 w-6 ${f.iconColor} group-hover:rotate-12 transition-transform duration-300`} />
              </div>
              <h3 className="mt-5 text-base font-bold tracking-tight text-foreground">{f.title}</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Target User Personas Interactive Tabs */}
      <section id="personas" className="bg-muted/10 border-y border-border/40 py-24 z-10 relative">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-12">
            <span className="text-[10px] uppercase font-bold tracking-wider bg-indigo-500/10 text-indigo-500 px-3 py-1 rounded-full border border-indigo-500/20">
              Role-Specific Workflows
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight mt-3 text-foreground">Designed for every team member</h2>
          </div>

          {/* Persona Segmented Controller */}
          <div className="flex gap-2 p-1.5 bg-card border border-border/50 rounded-3xl max-w-lg mx-auto mb-10 shadow-sm">
            <button
              onClick={() => setActiveTab("admin")}
              className={`flex-1 rounded-2xl py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === "admin"
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/10"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Company Admins
            </button>
            <button
              onClick={() => setActiveTab("hr")}
              className={`flex-1 rounded-2xl py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === "hr"
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/10"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              HR Managers
            </button>
            <button
              onClick={() => setActiveTab("staff")}
              className={`flex-1 rounded-2xl py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === "staff"
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/10"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Employees / Staff
            </button>
          </div>

          {/* Persona Content Display */}
          <div className="max-w-4xl mx-auto rounded-[32px] border border-border/50 bg-card p-8 md:p-10 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
            
            {activeTab === "admin" && (
              <div className="grid gap-8 md:grid-cols-2 items-center animate-in fade-in slide-in-from-right-3 duration-300">
                <div className="space-y-4">
                  <h3 className="text-2xl font-black text-foreground">Full Workspace Administration</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Set up your organization, customize facial matching similarity boundaries, connect your company Telegram bots, and manage subscription seats with total visibility.
                  </p>
                  <ul className="space-y-2 text-xs font-semibold text-muted-foreground pl-1">
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Manage Staff capacity thresholds</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Full API access and Webhook integration</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Configurable geo check-in parameters</li>
                  </ul>
                  <Link to="/signup" className="inline-flex items-center gap-1 bg-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-full hover:opacity-90 transition-opacity">
                    Register Admin Account <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="bg-muted/30 border border-border/40 rounded-2xl p-6 relative">
                  <div className="flex justify-between items-center pb-3 border-b border-border/40">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Admin Workspace Controls</span>
                    <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  </div>
                  <div className="space-y-3.5 pt-4 text-xs font-semibold text-muted-foreground">
                    <div className="flex justify-between items-center bg-background border border-border/40 p-2.5 rounded-xl">
                      <span>API Security Token</span>
                      <span className="font-mono text-[10px] text-primary">simple_token_***592</span>
                    </div>
                    <div className="flex justify-between items-center bg-background border border-border/40 p-2.5 rounded-xl">
                      <span>Similarity Cutoff</span>
                      <span className="text-foreground">80% Approved</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "hr" && (
              <div className="grid gap-8 md:grid-cols-2 items-center animate-in fade-in slide-in-from-right-3 duration-300">
                <div className="space-y-4">
                  <h3 className="text-2xl font-black text-foreground">Vigilant Live Verification Audits</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Instantly monitor staff arrivals, generate comprehensive attendance checklists (PDF & Excel), and visually verify attempts flagged by our intelligent AI facial matcher.
                  </p>
                  <ul className="space-y-2 text-xs font-semibold text-muted-foreground pl-1">
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Side-by-side low similarity visual audits</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> One-click monthly excel sheet generator</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Live heatmap check-in geocounts</li>
                  </ul>
                  <Link to="/signup" className="inline-flex items-center gap-1 bg-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-full hover:opacity-90 transition-opacity">
                    Join Workspace as Manager <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="bg-muted/30 border border-border/40 rounded-2xl p-6">
                  <div className="flex justify-between items-center pb-3 border-b border-border/40">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">AI Review queue</span>
                    <span className="text-[10px] font-bold bg-destructive/10 text-destructive border border-destructive/20 rounded-full px-2 py-0.5">3 Flagged</span>
                  </div>
                  <div className="space-y-3 pt-4 text-xs">
                    <div className="flex justify-between items-center bg-background border border-border/40 p-2.5 rounded-xl font-semibold">
                      <span>John Doe (Low similarity)</span>
                      <span className="text-warning">64.2% Match</span>
                    </div>
                    <div className="flex justify-between items-center bg-background border border-border/40 p-2.5 rounded-xl font-semibold">
                      <span>Sarah Smith (Valid match)</span>
                      <span className="text-success">98.1% Match</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "staff" && (
              <div className="grid gap-8 md:grid-cols-2 items-center animate-in fade-in slide-in-from-right-3 duration-300">
                <div className="space-y-4">
                  <h3 className="text-2xl font-black text-foreground">Effortless Web check-ins</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Zero app installs required. Staff can punch check-in and check-out on their smartphone browser with exact GPS accuracy, manage their tasks on a personal board, and view logs.
                  </p>
                  <ul className="space-y-2 text-xs font-semibold text-muted-foreground pl-1">
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Progressive Web App (PWA) on any device</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Built-in Daily task configuration boards</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary shrink-0" /> Personal check-in historical logs</li>
                  </ul>
                  <Link to="/signup" className="inline-flex items-center gap-1 bg-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-full hover:opacity-90 transition-opacity">
                    Join Employer's Workspace <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="bg-muted/30 border border-border/40 rounded-2xl p-6">
                  <div className="flex justify-between items-center pb-3 border-b border-border/40">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">My Personal Progress</span>
                    <span className="text-[10px] font-bold text-primary">80% Done</span>
                  </div>
                  <div className="space-y-3 pt-4 text-xs font-semibold">
                    <div className="flex justify-between items-center bg-background border border-border/40 p-2.5 rounded-xl text-muted-foreground">
                      <span>Completed Daily Punch</span>
                      <span className="text-success">Yes (08:42 AM)</span>
                    </div>
                    <div className="flex justify-between items-center bg-background border border-border/40 p-2.5 rounded-xl text-muted-foreground">
                      <span>Tasks Done</span>
                      <span className="text-primary">4 of 5 complete</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="mx-auto max-w-7xl px-6 py-24 z-10 relative">
        <div className="text-center mb-16">
          <span className="text-[10px] uppercase font-bold tracking-wider bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full border border-emerald-500/20">
            Transparent Pricing
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-3 sm:text-4xl text-foreground">
            Simple, predictable pricing
          </h2>
          <p className="mt-4 text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Start free, upgrade when you need more capacity. All plans include core GPS and AI verification.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              id: "free",
              name: "Free Starter",
              price: "$0",
              description: "For small teams and businesses setting up digital check-ins.",
              bgGradient: "bg-slate-500/5 border-slate-500/30",
              accent: "text-slate-500 bg-slate-500/10",
              features: [
                "Up to 10 staff members",
                "14-day logs history",
                "Standard AI selfie check-ins",
                "Geocoding & GPS tracking",
                "Telegram notifications",
              ],
            },
            {
              id: "premium",
              name: "Corporate Premium",
              price: "$15",
              period: "/mo",
              description: "For scaling workspaces requiring extended logs and operations.",
              bgGradient: "bg-indigo-500/5 border-indigo-500/30 ring-2 ring-indigo-500/20",
              accent: "text-indigo-500 bg-indigo-500/10",
              popular: true,
              features: [
                "Up to 50 staff members",
                "90-day logs history",
                "Live map monitor access",
                "XLSX timesheet exports",
                "AI identity reviews",
              ],
            },
            {
              id: "advance",
              name: "Advanced Plan",
              price: "$30",
              period: "/mo",
              description: "Full-scale corporate automation with priority queues.",
              bgGradient: "bg-amber-500/5 border-amber-500/30",
              accent: "text-amber-500 bg-amber-500/10",
              features: [
                "Up to 200 staff members",
                "Unlimited history logs",
                "Face Match tolerance controls",
                "Executive AI efficiency audits",
                "Priority 24/7 support",
              ],
            },
            {
              id: "enterprise",
              name: "Enterprise",
              price: "Custom",
              description: "Customized corporate solutions tailored to your organization.",
              bgGradient: "bg-rose-500/5 border-rose-500/30",
              accent: "text-rose-500 bg-rose-500/10",
              features: [
                "Unlimited staff members",
                "Bespoke domain & hosting",
                "Custom corporate branding",
                "End-to-end payroll integration",
                "Dedicated account manager",
              ],
            },
          ].map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-[32px] border p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${plan.bgGradient} bg-card`}
            >
              {plan.popular && (
                <div className="absolute top-0 right-8 -translate-y-1/2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-3.5 py-1 text-[10px] font-black tracking-wider uppercase text-white shadow-md">
                  Most Popular
                </div>
              )}
              
              <div>
                <h3 className="text-xl font-black text-foreground">{plan.name}</h3>
                <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed min-h-[40px]">{plan.description}</p>
                
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-black tracking-tight">{plan.price}</span>
                  {plan.period && <span className="text-sm font-bold text-muted-foreground">{plan.period}</span>}
                </div>

                <div className="mt-8 space-y-3">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div className={`mt-0.5 rounded-full p-0.5 ${plan.accent}`}>
                        <Check className="h-3 w-3 stroke-[3]" />
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground leading-snug">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                to="/signup"
                className={`mt-8 flex w-full items-center justify-center rounded-xl py-3 text-xs font-bold transition-all ${
                  plan.popular 
                    ? "bg-primary text-primary-foreground shadow-md hover:opacity-90" 
                    : "bg-muted/50 text-foreground hover:bg-muted"
                }`}
              >
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="mx-auto max-w-7xl px-6 py-24 z-10 relative">
        <div className="relative rounded-[36px] bg-gradient-to-br from-primary/10 via-violet-500/10 to-primary/5 border border-primary/10 p-12 md:p-20 text-center overflow-hidden">
          <div className="absolute -top-10 -right-10 h-48 w-48 rounded-full bg-primary/10 blur-[80px]" />
          <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-violet-500/10 blur-[80px]" />
          
          <div className="relative max-w-xl mx-auto space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-3.5 py-1 text-[10px] font-black uppercase text-primary tracking-widest border border-primary/30">
              Start Scaling Today
            </span>
            <h2 className="text-3xl font-black tracking-tight sm:text-4xl text-foreground">
              Ready to completely eliminate attendance fraud?
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Join trust-centric organizations that rely on SimplePSM for transparent, AI-verified geolocation workforce records.
            </p>
            <div className="flex justify-center gap-3 pt-4">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-xs font-bold text-primary-foreground shadow-xl shadow-primary/25 hover:opacity-95 transition-all hover:scale-[1.02] active:scale-95"
              >
                Create Free Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-10 bg-card/20 relative z-10">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4.5 w-4.5 text-primary" />
            <span className="font-semibold text-foreground">SimplePSM</span>
          </div>
          <div className="flex gap-6">
            <Link to="/docs" className="hover:text-foreground transition-colors font-medium">Documentation</Link>
            <a href="#features" className="hover:text-foreground transition-colors font-medium">Features</a>
            <a href="#simulator" className="hover:text-foreground transition-colors font-medium">Simulator</a>
            <a href="#pricing" className="hover:text-foreground transition-colors font-medium">Pricing</a>
            <Link to="/login" className="hover:text-foreground transition-colors font-medium">Sign In</Link>
          </div>
          <span>© {new Date().getFullYear()} SimplePSM. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
