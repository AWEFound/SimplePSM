import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/ui-bits";
import { 
  BookOpen, Compass, Key, Settings, Fingerprint, ShieldAlert, AlertCircle, HelpCircle, 
  ArrowLeft, ArrowRight, CheckCircle2, MessageSquare, Copy, Terminal, ShieldCheck
} from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/docs")({
  component: DocsPage,
});

interface Topic {
  id: string;
  title: string;
  icon: any;
  category: string;
}

const topics: Topic[] = [
  { id: "getting-started", title: "Getting Started", icon: Compass, category: "Basics" },
  { id: "telegram-bot", title: "Telegram Bot Alert Setup", icon: MessageSquare, category: "Integrations" },
  { id: "ai-verification", title: "AI Selfie Verification", icon: Fingerprint, category: "Security" },
  { id: "anti-gps-spoofing", title: "Anti-GPS Spoofing", icon: ShieldCheck, category: "Security" },
  { id: "admin-console", title: "Admin Console Guide", icon: Settings, category: "Basics" },
  { id: "faq", title: "Frequently Asked Questions", icon: HelpCircle, category: "Resources" },
];

function DocsPage() {
  const [activeTopic, setActiveTopic] = useState("getting-started");
  const [copiedText, setCopiedText] = useState("");

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success("Command copied to clipboard!");
    setTimeout(() => setCopiedText(""), 2000);
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Decorative background orbs */}
      <div className="absolute top-0 left-0 h-96 w-96 rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-violet-500/5 blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl bg-background/80 sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-md">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-bold tracking-tight">SimplePSM Docs</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Link>
            <ThemeToggle />
            <Link
              to="/signup"
              className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02]"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left Sidebar Navigation */}
          <aside className="w-full lg:w-64 shrink-0 rounded-3xl border border-border/50 bg-card/60 backdrop-blur-md p-4 shadow-sm">
            <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-3 mb-3">
              Documentation
            </div>
            
            <div className="space-y-6">
              {["Basics", "Integrations", "Security", "Resources"].map((cat) => {
                const catTopics = topics.filter(t => t.category === cat);
                if (catTopics.length === 0) return null;
                return (
                  <div key={cat} className="space-y-1">
                    <h4 className="text-[10px] font-bold text-foreground/50 ml-3 uppercase tracking-widest">{cat}</h4>
                    <div className="space-y-0.5">
                      {catTopics.map((topic) => {
                        const Icon = topic.icon;
                        const isActive = activeTopic === topic.id;
                        return (
                          <button
                            key={topic.id}
                            onClick={() => setActiveTopic(topic.id)}
                            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition-all ${
                              isActive
                                ? "bg-primary/10 text-primary border-l-2 border-primary"
                                : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                            }`}
                          >
                            <Icon className={`h-4 w-4 ${isActive ? "text-primary animate-pulse" : "text-muted-foreground/75"}`} />
                            {topic.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Content Area */}
          <main className="flex-1 rounded-[32px] border border-border/50 bg-card p-8 md:p-10 shadow-xl shadow-black/5 animate-in fade-in slide-in-from-bottom-2 duration-300">
            
            {/* GETTING STARTED CONTENT */}
            {activeTopic === "getting-started" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-primary/10 text-primary px-3 py-1 rounded-full border border-primary/20">
                    Quick Start
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-3">Getting Started with SimplePSM</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    Welcome to SimplePSM! This guide will walk you through the absolute essentials to setup your organization workspace, register personnel, and deploy secure check-in kiosks in less than 5 minutes.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-3 mt-6">
                  <div className="bg-muted/30 border border-border/30 rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="h-8 w-8 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center font-bold text-sm">1</div>
                      <h4 className="font-bold text-sm mt-3">Register Workspace</h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Create a unified space for your team under your unique corporate identity.</p>
                    </div>
                  </div>
                  <div className="bg-muted/30 border border-border/30 rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="h-8 w-8 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold text-sm">2</div>
                      <h4 className="font-bold text-sm mt-3">Invite Your Staff</h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Generate invite links to securely onboard employees with profile reference photos.</p>
                    </div>
                  </div>
                  <div className="bg-muted/30 border border-border/30 rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-sm">3</div>
                      <h4 className="font-bold text-sm mt-3">Enable Telegram Alerts</h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Connect a Telegram channel or group to receive instant check-in notifications.</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/50 pt-6 space-y-4">
                  <h3 className="font-bold text-lg">Step 1: Creating Your Admin Account</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Visit the <Link to="/signup" className="text-primary underline">Sign up page</Link>, toggle the mode to **New Company (Admin)**, and type in your name and company name. SimplePSM instantly provisions a new workspace sandbox.
                  </p>

                  <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex gap-3 text-xs text-primary">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <div>
                      <span className="font-bold">Pro Tip:</span> The company admin receives full configuration credentials. You will be able to designate additional HR managers under the staff console anytime.
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/50 pt-6 space-y-4">
                  <h3 className="font-bold text-lg">Step 2: Onboarding Staff & Reference Capture</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    To make facial recognition secure, every employee must upload a verified reference photo when onboarding. Standard users join via a shared **Organization Invite Link** copyable from your Staff screen. During onboarding, they must capture or supply their primary face card, which serves as the permanent verification token.
                  </p>
                </div>

                <div className="pt-6 flex justify-between items-center border-t border-border/40">
                  <span className="text-xs text-muted-foreground">Was this guide helpful?</span>
                  <button 
                    onClick={() => setActiveTopic("telegram-bot")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-md hover:opacity-95"
                  >
                    Next: Telegram Bot Alerts <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* TELEGRAM BOT ALERT SETUP */}
            {activeTopic === "telegram-bot" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-sky-500/10 text-sky-500 px-3 py-1 rounded-full border border-sky-500/20">
                    Integration Setup
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-3">Telegram Real-time Alert Setup</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    SimplePSM broadcasts high-fidelity attendance alerts directly to your team's Telegram group or channel. Setup is fully automated and takes less than 2 minutes.
                  </p>
                </div>

                <div className="bg-muted/40 border border-border/30 rounded-2xl p-5 space-y-4">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <MessageSquare className="h-4.5 w-4.5 text-primary" /> Step-by-Step Instructions
                  </h3>
                  
                  <ol className="space-y-4 text-xs text-muted-foreground list-decimal pl-4">
                    <li>
                      <span className="font-bold text-foreground">Launch BotFather on Telegram</span>
                      <p className="mt-1">Open Telegram, search for <span className="font-mono bg-muted px-1 py-0.5 rounded text-primary">@BotFather</span> and send the command:</p>
                      <div className="flex items-center justify-between bg-background border border-border/60 rounded-xl px-4 py-2 mt-2 font-mono text-[11px] text-foreground">
                        <span>/newbot</span>
                        <button onClick={() => handleCopy("/newbot")} className="text-primary hover:opacity-85">
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                    <li>
                      <span className="font-bold text-foreground">Extract your Bot Token</span>
                      <p className="mt-1">Follow the prompts to name your bot. BotFather will reply with an API Token looking like this:</p>
                      <div className="bg-background border border-border/60 rounded-xl px-4 py-2 mt-2 font-mono text-[10px] text-muted-foreground select-none">
                        123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
                      </div>
                    </li>
                    <li>
                      <span className="font-bold text-foreground">Retrieve your Target Group/Chat ID</span>
                      <p className="mt-1">Add your new bot to your target HR Telegram Group or Channel as an **administrator**. To quickly fetch your group chat ID, add <span className="font-mono bg-muted px-1 py-0.5 rounded text-primary">@RawDataBot</span> to the chat, or forward any message to it to see the chat details.</p>
                      <div className="bg-destructive/5 border border-destructive/10 rounded-xl p-3 flex gap-2.5 mt-2">
                        <AlertCircle className="h-4.5 w-4.5 text-destructive shrink-0" />
                        <span className="text-[10px] text-destructive font-medium">Chat IDs for standard groups typically begin with a negative sign (e.g. -1001847192842). Be sure to include the negative sign in your settings panel!</span>
                      </div>
                    </li>
                    <li>
                      <span className="font-bold text-foreground">Apply Settings inside SimplePSM</span>
                      <p className="mt-1">Head to the **Settings** tab in your sidebar, paste the **Bot Token** and **Chat ID**, and press **Test Connection**. SimplePSM will dispatch an encrypted handshake message to verify successful routing.</p>
                    </li>
                  </ol>
                </div>

                <div className="pt-6 flex justify-between items-center border-t border-border/40">
                  <button 
                    onClick={() => setActiveTopic("getting-started")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-bold hover:bg-muted/50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous
                  </button>
                  <button 
                    onClick={() => setActiveTopic("ai-verification")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-md hover:opacity-95"
                  >
                    Next: AI Verification <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* AI SELFIE VERIFICATION */}
            {activeTopic === "ai-verification" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-violet-500/10 text-violet-500 px-3 py-1 rounded-full border border-violet-500/20">
                    Deep Learning Security
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-3">AI Face Similarity Verification</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    SimplePSM secures check-ins by analyzing facial features. Rather than a simple profile comparison, our system leverages deep learning similarity networks to ensure presence.
                  </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2 mt-6">
                  <div className="border border-border/60 bg-muted/20 rounded-2xl p-5">
                    <h3 className="font-bold text-sm flex items-center gap-2 mb-2">
                      <Fingerprint className="h-4.5 w-4.5 text-primary" /> Similarity Thresholds
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Every punch selfie is parsed and reduced to a 128-dimension vector mapping face structure. We compute the Euclidean distance against the staff's reference token.
                    </p>
                    <ul className="mt-3 space-y-1.5 text-xs font-semibold">
                      <li className="flex items-center gap-2 text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" /> &gt; 80% Match: Auto-Approved
                      </li>
                      <li className="flex items-center gap-2 text-warning">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 60% - 80% Match: Flagged for HR review
                      </li>
                      <li className="flex items-center gap-2 text-destructive">
                        <CheckCircle2 className="h-3.5 w-3.5" /> &lt; 60% Match: Auto-Blocked / Audited
                      </li>
                    </ul>
                  </div>

                  <div className="border border-border/60 bg-muted/20 rounded-2xl p-5">
                    <h3 className="font-bold text-sm flex items-center gap-2 mb-2">
                      <ShieldAlert className="h-4.5 w-4.5 text-primary" /> Anti-Spoofing & Audits
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      SimplePSM incorporates multiple checks to eliminate fraud:
                    </p>
                    <ul className="mt-3 space-y-1.5 text-[11px] text-muted-foreground list-disc pl-4">
                      <li><span className="font-bold text-foreground">Replay Guard:</span> Blocks pre-recorded screenshots or photos held in front of the lens.</li>
                      <li><span className="font-bold text-foreground">Hardware Lock:</span> Verifies canvas context to prevent virtual webcam injections.</li>
                      <li><span className="font-bold text-foreground">Low Similarity Flag:</span> Flagged check-ins allow HR to visually inspect captures under `/hr-reviews`.</li>
                    </ul>
                  </div>
                </div>

                <div className="pt-6 flex justify-between items-center border-t border-border/40">
                  <button 
                    onClick={() => setActiveTopic("telegram-bot")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-bold hover:bg-muted/50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous
                  </button>
                  <button 
                    onClick={() => setActiveTopic("anti-gps-spoofing")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-md hover:opacity-95"
                  >
                    Next: Anti-GPS Spoofing <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* ANTI-GPS SPOOFING */}
            {activeTopic === "anti-gps-spoofing" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-rose-500/10 text-rose-500 px-3 py-1 rounded-full border border-rose-500/20">
                    Location Security
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-3">Anti-GPS Spoofing Guard</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    Preventing "proxy" check-ins is fundamental to attendance trust. SimplePSM incorporates browser-level and server-side geofencing audits.
                  </p>
                </div>

                <div className="bg-muted/30 border border-border/30 rounded-2xl p-5 space-y-4">
                  <h3 className="font-bold text-sm">How GPS Security Works</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    When an employee punches, SimplePSM requests high-accuracy browser geolocation. The coordinates are cross-analyzed through multiple security parameters:
                  </p>
                  
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="bg-background border border-border/60 rounded-xl p-4">
                      <h4 className="text-xs font-bold text-foreground mb-1">High Accuracy Constraint</h4>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Forces the device to poll hardware satellite/cellular sensors rather than network caches, resulting in absolute accuracy bounds.
                      </p>
                    </div>
                    <div className="bg-background border border-border/60 rounded-xl p-4">
                      <h4 className="text-xs font-bold text-foreground mb-1">IP-Location Cross Audit</h4>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Cross-checks reported GPS coordinates against the device's ISP routing node location. Highly divergent results trigger fraud audits.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-6 flex justify-between items-center border-t border-border/40">
                  <button 
                    onClick={() => setActiveTopic("ai-verification")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-bold hover:bg-muted/50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous
                  </button>
                  <button 
                    onClick={() => setActiveTopic("admin-console")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-md hover:opacity-95"
                  >
                    Next: Admin Console <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* ADMIN CONSOLE GUIDE */}
            {activeTopic === "admin-console" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-amber-500/10 text-amber-500 px-3 py-1 rounded-full border border-amber-500/20">
                    Workspace Management
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-3">Admin Console Guide</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    Learn how to configure your corporate parameters, assign manager roles, manage subscription tiers, and audit flagged selfie records.
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-base">Key Administrative Pillars</h3>
                  
                  <div className="divide-y divide-border/50 border border-border/60 rounded-2xl bg-muted/20 overflow-hidden">
                    <div className="p-4 flex gap-3 text-xs">
                      <div className="h-6 w-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">1</div>
                      <div>
                        <span className="font-bold text-foreground">HR & Role Delegation</span>
                        <p className="text-muted-foreground mt-0.5">Under the **Staff** panel, assign HR permissions to specific users. HR staff can inspect flagged identity audits and download monthly logs.</p>
                      </div>
                    </div>
                    <div className="p-4 flex gap-3 text-xs">
                      <div className="h-6 w-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">2</div>
                      <div>
                        <span className="font-bold text-foreground">Audit Flagged Matches</span>
                        <p className="text-muted-foreground mt-0.5">When similarity falls below 80%, the system flags it. Visually review side-by-side matches on `/hr-reviews` and click **Approve** or **Decline**.</p>
                      </div>
                    </div>
                    <div className="p-4 flex gap-3 text-xs">
                      <div className="h-6 w-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">3</div>
                      <div>
                        <span className="font-bold text-foreground">Capacity Locks & Upgrades</span>
                        <p className="text-muted-foreground mt-0.5">Workspace size caps are enforced based on subscription plans (Free: 10, Premium: 50, Advanced: 200, Enterprise: Unlimited). Access billing parameters anytime to scale active staff ceilings.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 flex justify-between items-center border-t border-border/40">
                  <button 
                    onClick={() => setActiveTopic("anti-gps-spoofing")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-bold hover:bg-muted/50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous
                  </button>
                  <button 
                    onClick={() => setActiveTopic("faq")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-md hover:opacity-95"
                  >
                    Next: FAQ <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* FREQUENTLY ASKED QUESTIONS */}
            {activeTopic === "faq" && (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider bg-indigo-500/10 text-indigo-500 px-3 py-1 rounded-full border border-indigo-500/20">
                    Frequently Asked Questions
                  </span>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-3">FAQ & Common Questions</h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    Have questions about setting up SimplePSM? Browse our database of community questions and quick answers.
                  </p>
                </div>

                <div className="space-y-4">
                  {[
                    {
                      q: "What happens when my staff limits are reached?",
                      a: "Once you hit your tier cap (e.g. 10 users on the Free plan), your invite links and manual user addition forms are temporarily locked. Your active employees can continue to check in and out perfectly. To add more staff, simply click 'Upgrade Workspace Plan' inside the Staff dashboard."
                    },
                    {
                      q: "Do employees need to download a separate mobile app?",
                      a: "No! SimplePSM is a 100% progressive web application. Employees can perform GPS check-ins, snap live verification selfies, and configure schedules from any standard mobile or desktop web browser instantly."
                    },
                    {
                      q: "Is employee facial recognition data shared or sold?",
                      a: "Absolutely not. SimplePSM is built with compliance first. We only store encrypted vector embeddings (mathematical maps of face contours) inside a secure sandboxed vault. The raw selfie captures are purely utilized for visual reference and are fully owned by the respective organization workspace."
                    },
                    {
                      q: "Can I customized payroll integrations?",
                      a: "Yes! Our Enterprise tier comes fully supported with bespoke payroll integrations. Contact support inside the Pricing page to schedule a configuration appointment."
                    }
                  ].map((faq, idx) => (
                    <div key={idx} className="border border-border/50 rounded-2xl p-4 bg-muted/10 hover:border-primary/20 transition-all">
                      <h4 className="font-bold text-xs text-foreground flex gap-2">
                        <span className="text-primary font-extrabold">Q:</span> {faq.q}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-2 leading-relaxed pl-4">
                        {faq.a}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-6 flex justify-between items-center border-t border-border/40">
                  <button 
                    onClick={() => setActiveTopic("admin-console")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-xs font-bold hover:bg-muted/50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous
                  </button>
                  <Link 
                    to="/signup" 
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold shadow-md hover:opacity-95"
                  >
                    Register Workspace Now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
            
          </main>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="border-t border-border/50 py-8 mt-12 bg-card/30">
        <div className="mx-auto max-w-7xl px-6 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="font-semibold">SimplePSM Docs</span>
          </div>
          <span>© {new Date().getFullYear()} SimplePSM. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
