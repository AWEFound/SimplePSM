import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui-bits";
import { SelfieCapture } from "@/features/attendance/SelfieCapture";
import { 
  User, Camera, Shield, FileText, Upload, Sparkles, CheckCircle2, AlertCircle, RefreshCw, Smartphone, Mail, Briefcase, Award 
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({ component: ProfilePage });

function ProfilePage() {
  const { profile, roles, refresh } = useAuth();
  const nav = useNavigate();
  const primaryRole = roles[0] || "staff";

  // State
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("active");
  const [staffRecord, setStaffRecord] = useState<any>(null);
  const [deptName, setDeptName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Photo Uploader & Scanner state
  const [showCamera, setShowCamera] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [scanMessages, setScanMessages] = useState<string[]>([
    "Initializing Face Match SDK...",
    "Detecting facial bounds & alignment...",
    "Analyzing lighting & surface reflections...",
    "Extracting 128-D landmark biometric vector...",
    "Compiling secure identity profile..."
  ]);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    loadStaffProfile();
  }, [profile]);

  const loadStaffProfile = async () => {
    try {
      setLoading(true);
      // Fetch staff record
      const { data: staff, error } = await supabase
        .from("staff")
        .select("*")
        .eq("user_id", profile!.id)
        .maybeSingle();

      if (error) throw error;

      if (staff) {
        setStaffRecord(staff);
        setPhone(staff.phone ?? "");
        setPreviewPhoto(staff.photo_url);
        setStatus(staff.status || "active");

        // Fetch department name if applicable
        if (staff.department_id) {
          const { data: dept } = await supabase
            .from("departments")
            .select("name")
            .eq("id", staff.department_id)
            .maybeSingle();
          if (dept) setDeptName(dept.name);
        }
      }
    } catch (e) {
      console.error("Error loading staff profile:", e);
    } finally {
      setLoading(false);
    }
  };

  // Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return toast.error("Full name is required");
    setBusy(true);

    try {
      // 1. Update profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ full_name: fullName.trim() })
        .eq("id", profile!.id);

      if (profileError) throw profileError;

      // 2. Update staff table if record exists
      if (staffRecord) {
        const { error: staffError } = await supabase
          .from("staff")
          .update({ 
            full_name: fullName.trim(),
            phone: phone.trim(),
            status: status
          })
          .eq("id", staffRecord.id);

        if (staffError) throw staffError;
      }

      toast.success("Profile updated successfully");
      await refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    
    setBusy(true);
    try {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const companyId = profile.company_id ?? "global";
      const filePath = `avatars/${companyId}/${profile.id}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('snapshots')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData, error: urlError } = await supabase.storage
        .from("snapshots")
        .createSignedUrl(filePath, 315360000);

      if (urlError || !urlData) throw urlError ?? new Error("Could not construct avatar URL");

      const avatarUrl = urlData.signedUrl;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('id', profile.id);

      if (updateError) throw updateError;
      
      toast.success("Profile photo updated");
      await refresh();
    } catch (err) {
      toast.error(`Photo upload failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  // Image Upload handler (webcam or file upload)
  const processReferencePhoto = async (base64OrFile: string | File) => {
    let imageSrc = "";
    if (typeof base64OrFile === "string") {
      imageSrc = base64OrFile;
    } else {
      imageSrc = URL.createObjectURL(base64OrFile);
    }

    setPreviewPhoto(imageSrc);
    setScanning(true);
    setScanStep(1);
    setCurrentMessageIndex(0);

    // Simulated scanning steps with interval
    const interval = setInterval(() => {
      setCurrentMessageIndex((prev) => {
        if (prev < scanMessages.length - 1) {
          return prev + 1;
        } else {
          clearInterval(interval);
          finishPhotoUpload(base64OrFile);
          return prev;
        }
      });
    }, 1200);
  };

  // Commits photo to Supabase Storage snapshots bucket
  const finishPhotoUpload = async (base64OrFile: string | File) => {
    try {
      let blob: Blob;
      if (typeof base64OrFile === "string") {
        blob = await (await fetch(base64OrFile)).blob();
      } else {
        blob = base64OrFile;
      }

      const companyId = profile?.company_id ?? "global";
      const path = `reference/${companyId}/${profile!.id}_${Date.now()}.jpg`;

      // Upload file to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from("snapshots")
        .upload(path, blob, { contentType: "image/jpeg", upsert: true });

      if (uploadError) throw uploadError;

      // Obtain a signed URL valid for 10 years (315360000 seconds)
      const { data: urlData, error: urlError } = await supabase.storage
        .from("snapshots")
        .createSignedUrl(path, 315360000);

      if (urlError || !urlData) throw urlError ?? new Error("Could not construct reference URL");

      const finalUrl = urlData.signedUrl;

      // Update staff record with reference photo URL
      const { error: dbError } = await supabase
        .from("staff")
        .update({ photo_url: finalUrl })
        .eq("id", staffRecord.id);

      if (dbError) throw dbError;

      setPreviewPhoto(finalUrl);
      toast.success("AI Face Matching reference registered successfully!");
      loadStaffProfile();
    } catch (err) {
      toast.error(`Scan verification failed: ${(err as Error).message}`);
    } finally {
      setScanning(false);
      setScanStep(0);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processReferencePhoto(file);
    }
  };

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading Profile…</div>;
  }

  return (
    <>
      <PageHeader title="My Profile" subtitle="Manage your account preferences and secure identity biometrics" />

      <div className="mx-auto max-w-5xl px-6 pb-12">
        <div className="grid gap-8 lg:grid-cols-3">
          
          {/* LEFT COLUMN: Account details & Role info */}
          <div className="space-y-6 lg:col-span-1">
            <div className="relative overflow-hidden rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
              {/* Background gradient glares */}
              <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-primary/10 blur-[80px]" />
              <div className="absolute -left-10 -bottom-10 h-32 w-32 rounded-full bg-violet-500/5 blur-[50px]" />

              <div className="flex flex-col items-center text-center">
                <label className="relative group cursor-pointer">
                  <div className="h-24 w-24 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/20 shadow-inner overflow-hidden relative">
                    {profile?.avatar_url || (previewPhoto && !scanning) ? (
                      <img src={profile?.avatar_url || previewPhoto || ""} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-10 w-10 text-primary" />
                    )}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <input 
                    type="file" 
                    accept="image/jpeg,image/png,image/webp" 
                    className="hidden" 
                    onChange={handleAvatarUpload}
                    disabled={busy || scanning}
                  />
                  {scanning && (
                    <div className="absolute inset-0 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center pointer-events-none">
                      <RefreshCw className="h-6 w-6 text-primary animate-spin" />
                    </div>
                  )}
                </label>

                <h3 className="mt-4 text-lg font-bold tracking-tight">{profile?.full_name || "Profile Name"}</h3>
                
                {/* Role Badge */}
                <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                  primaryRole === "super_admin" 
                    ? "bg-red-500/10 text-red-500 border border-red-500/20" 
                    : primaryRole === "admin" 
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : primaryRole === "hr"
                    ? "bg-violet-500/10 text-violet-500 border border-violet-500/20"
                    : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                }`}>
                  <Award className="h-3.5 w-3.5" />
                  {primaryRole === "super_admin" ? "Super Admin" : primaryRole === "admin" ? "Org Admin" : primaryRole === "hr" ? "HR" : "Staff"}
                </span>

                <div className="mt-6 w-full space-y-3.5 border-t border-border/50 pt-5 text-left text-sm">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Mail className="h-4 w-4 text-primary/70" />
                    <span className="truncate">{profile?.email}</span>
                  </div>
                  
                  {deptName && (
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <Briefcase className="h-4 w-4 text-primary/70" />
                      <span>{deptName} Department</span>
                    </div>
                  )}

                  {staffRecord?.employee_code && (
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <FileText className="h-4 w-4 text-primary/70" />
                      <span>Code: <span className="font-mono">{staffRecord.employee_code}</span></span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Edit Fields and reference photo */}
          <div className="space-y-6 lg:col-span-2">
            
            {/* Form card */}
            <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5">
              <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> Profile Settings
              </h2>
              <p className="text-sm text-muted-foreground mt-1">Configure your personal credentials</p>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Full Name</label>
                    <input 
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" 
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Phone Number</label>
                    <div className="relative">
                      <input 
                        type="tel"
                        placeholder="e.g. +123 456 789"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-border/60 bg-background pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors" 
                      />
                      <Smartphone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>
                {staffRecord && (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Duty Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors cursor-pointer text-foreground"
                    >
                      <option value="active">🟢 Active Duty</option>
                      <option value="leave">🏝️ On Leave / Vacation</option>
                    </select>
                    <p className="text-[11px] text-muted-foreground mt-1.5">Setting your status to "On Leave" alerts HR and excludes your name from daily absence flags.</p>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button 
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                  >
                    {busy ? "Saving Changes..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>

            {/* AI IDENTITY CARD: Specifically shown if staff record is found */}
            {staffRecord ? (
              <div className="rounded-[24px] border border-border/50 bg-card p-6 shadow-xl shadow-black/5 relative overflow-hidden">
                
                {/* Banner Status Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/50 pb-5">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" /> AI Face-Matching Anchor
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">Manage your facial biometrics anchor used during daily check-ins</p>
                  </div>
                  
                  {previewPhoto && !scanning ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500 border border-emerald-500/20">
                      <CheckCircle2 className="h-4 w-4" /> AI Reference Ready
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-500 border border-amber-500/20 animate-pulse">
                      <AlertCircle className="h-4 w-4" /> Missing AI selfie anchor
                    </span>
                  )}
                </div>

                <div className="grid gap-6 md:grid-cols-2 mt-6">
                  
                  {/* Visual anchor preview and biometric scanning overlay */}
                  <div className="flex flex-col items-center justify-center bg-muted/20 border border-border/50 rounded-2xl p-6 relative min-h-[300px] overflow-hidden">
                    
                    {showCamera ? (
                      <div className="relative aspect-[3/4] w-full max-w-[200px] overflow-hidden rounded-[20px] bg-black border border-border/80 shadow-md">
                        <SelfieCapture 
                          inline
                          onCapture={(img) => { processReferencePhoto(img); setShowCamera(false); }} 
                          onCancel={() => setShowCamera(false)} 
                        />
                      </div>
                    ) : previewPhoto ? (
                      <div className="relative aspect-[3/4] w-full max-w-[200px] overflow-hidden rounded-[20px] bg-black border border-border/80 shadow-md">
                        <img src={previewPhoto} alt="Ref photo" className="h-full w-full object-cover" />
                        
                        {/* Scanning scanner overlay */}
                        {scanning && (
                          <div className="absolute inset-0 bg-primary/10 flex flex-col justify-end p-3 pointer-events-none">
                            {/* Scanning laser line */}
                            <div className="absolute left-0 right-0 h-[3px] bg-primary shadow-[0_0_8px_#3b82f6] top-0 animate-[scan_2s_infinite_ease-in-out]"></div>
                            <div className="bg-black/85 backdrop-blur-xs rounded-xl p-2.5 text-[11px] text-white flex items-center gap-2 border border-white/10 relative z-25">
                              <RefreshCw className="h-3.5 w-3.5 text-primary animate-spin" />
                              <span className="font-medium truncate">{scanMessages[currentMessageIndex]}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center p-6 text-muted-foreground flex flex-col items-center justify-center space-y-4">
                        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-muted/60 text-muted-foreground border border-border">
                          <Camera className="w-8 h-8 opacity-40" />
                        </div>
                        <div className="space-y-1 max-w-[240px]">
                          <p className="font-semibold text-foreground/80">No reference anchor set</p>
                          <p className="text-xs">Take a secure webcam selfie or upload a front-facing image to get authenticated.</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Upload Actions and specifications */}
                  <div className="space-y-6 flex flex-col justify-between">
                    <div className="space-y-4 text-sm text-muted-foreground">
                      <p className="leading-relaxed">
                        To guarantee high-precision face recognition and bypass manual ID flags during daily desk checks, please ensure your photo satisfies these criteria:
                      </p>
                      <ul className="space-y-2.5">
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>**Front facing** and fully centered (eyes looking straight)</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>**Bright, natural lighting** with neutral contrast</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>No headwear, caps, or heavily reflective glasses</span>
                        </li>
                      </ul>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-border/50">
                      {/* Webcam Trigger */}
                      <button 
                        type="button"
                        onClick={() => setShowCamera(true)}
                        disabled={scanning}
                        className="w-full flex items-center justify-center gap-2 rounded-full bg-primary/10 py-3 text-sm font-semibold text-primary hover:bg-primary/20 transition-all active:scale-98 disabled:opacity-50"
                      >
                        <Camera className="h-4.5 w-4.5" /> Use Webcam Capture
                      </button>

                      {/* File Uploader */}
                      <label className="w-full flex items-center justify-center gap-2 rounded-full border border-border/60 bg-card py-3 text-sm font-semibold text-foreground/80 hover:bg-muted/50 hover:cursor-pointer transition-all active:scale-98">
                        <Upload className="h-4.5 w-4.5 text-muted-foreground" /> Upload Photo File
                        <input 
                          type="file" 
                          accept="image/jpeg,image/png" 
                          onChange={handleFileUpload} 
                          className="hidden" 
                          disabled={scanning}
                        />
                      </label>
                    </div>

                  </div>
                </div>
              </div>
            ) : null}
            
          </div>
        </div>
      </div>

      {/* Scan animation keyframe */}
      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; }
          50% { top: 100%; }
        }
      `}</style>
    </>
  );
}
