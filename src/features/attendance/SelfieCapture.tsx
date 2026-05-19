import React, { useRef, useState, useCallback, useEffect } from "react";
import { Camera, X, Check, RefreshCw, Aperture } from "lucide-react";

interface SelfieCaptureProps {
  onCapture: (base64Image: string) => void;
  onCancel: () => void;
  inline?: boolean;
}

export function SelfieCapture({ onCapture, onCancel, inline = false }: SelfieCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(true);

  const [capturedImg, setCapturedImg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      setCameraReady(false);

      // Always stop previous stream first
      stopStream();

      // Small delay to let hardware release
      await new Promise(r => setTimeout(r, 200));

      if (!mountedRef.current) return;

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });

      if (!mountedRef.current) {
        mediaStream.getTracks().forEach(t => t.stop());
        return;
      }

      streamRef.current = mediaStream;

      const video = videoRef.current;
      if (!video) return;

      video.srcObject = mediaStream;

      // Use a promise-based approach to ensure video actually plays
      const playVideo = async () => {
        try {
          await video.play();
        } catch {
          // play() can fail if user hasn't interacted yet - retry once
          await new Promise(r => setTimeout(r, 500));
          if (mountedRef.current) await video.play().catch(console.error);
        }
      };

      // Wait for video metadata, then play
      if (video.readyState >= 2) {
        await playVideo();
        if (mountedRef.current) setCameraReady(true);
      } else {
        video.onloadeddata = async () => {
          await playVideo();
          if (mountedRef.current) setCameraReady(true);
        };
      }

      // Safety: poll to verify the video is actually playing (not blank)
      let attempts = 0;
      const checkInterval = setInterval(() => {
        attempts++;
        if (!mountedRef.current || attempts > 20) {
          clearInterval(checkInterval);
          return;
        }
        if (video.videoWidth > 0 && video.videoHeight > 0 && !video.paused) {
          setCameraReady(true);
          clearInterval(checkInterval);
        }
      }, 250);

    } catch (err) {
      console.error("Camera error:", err);
      if (mountedRef.current) {
        setError("Camera access denied or unavailable. Please grant camera permissions in your browser settings and try again.");
      }
    }
  }, [stopStream]);

  useEffect(() => {
    mountedRef.current = true;
    startCamera();
    return () => {
      mountedRef.current = false;
      stopStream();
    };
  }, [startCamera, stopStream]);

  const doCapture = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Mirror the image to match the preview
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const base64 = canvas.toDataURL("image/jpeg", 0.85);
        setCapturedImg(base64);

        // Flash effect
        setFlash(true);
        setTimeout(() => setFlash(false), 200);
      }
    }
  }, []);

  const handleCapture = () => {
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      doCapture();
      setCountdown(null);
      return;
    }
    const t = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, doCapture]);

  const handleRetake = () => {
    setCapturedImg(null);
    // Restart camera after retake
    startCamera();
  };

  const handleConfirm = () => {
    if (capturedImg) {
      stopStream();
      onCapture(capturedImg);
    }
  };

  const cameraViewport = (
    <div className="relative w-full h-full bg-black/95 flex items-center justify-center overflow-hidden">
      {error ? (
        <div className="text-center p-4 space-y-3">
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-destructive/10 border border-destructive/20">
            <Camera className="h-4 w-4 text-destructive/70" />
          </div>
          <div className="space-y-1 max-w-[200px] mx-auto">
            <p className="text-[11px] font-semibold text-white/90">Camera Unavailable</p>
            <p className="text-[9px] text-white/50 leading-tight">{error}</p>
          </div>
          <button
            onClick={startCamera}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 px-3 py-1.5 text-[10px] font-medium transition-colors border border-white/10"
          >
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      ) : capturedImg ? (
        <img src={capturedImg} alt="Captured selfie" className="w-full h-full object-cover" />
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover transform scale-x-[-1]"
          />
          {/* Show loading spinner while camera isn't ready */}
          {!cameraReady && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="h-6 w-6 text-primary animate-spin" />
              <p className="text-[10px] text-white/60 font-medium">Starting camera…</p>
            </div>
          )}
        </>
      )}
      <canvas ref={canvasRef} className="hidden" />

      {/* Flash overlay */}
      {flash && <div className="absolute inset-0 bg-white z-30 animate-pulse" />}

      {/* Face guide overlay */}
      {!capturedImg && !error && cameraReady && (
        <div className="absolute inset-0 pointer-events-none z-10">
          {/* Vignette corners */}
          <div className="absolute top-3 left-3 w-6 h-6 border-l-2 border-t-2 border-white/50 rounded-tl-md" />
          <div className="absolute top-3 right-3 w-6 h-6 border-r-2 border-t-2 border-white/50 rounded-tr-md" />
          <div className="absolute bottom-3 left-3 w-6 h-6 border-l-2 border-b-2 border-white/50 rounded-bl-md" />
          <div className="absolute bottom-3 right-3 w-6 h-6 border-r-2 border-b-2 border-white/50 rounded-br-md" />

          {/* Face oval guide */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[55%] w-28 h-36 border-[2px] border-dashed border-white/40 rounded-[50%] shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />

          {/* Hint text at bottom */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
            <span className="bg-black/60 backdrop-blur-sm text-white/80 text-[8px] font-medium px-2 py-0.5 rounded-full border border-white/10">
              Center face inside guide
            </span>
          </div>
        </div>
      )}

      {/* Countdown overlay */}
      {countdown !== null && countdown > 0 && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
          <div className="h-12 w-12 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center animate-pulse shadow-2xl">
            <span className="text-xl font-bold text-white drop-shadow-lg">{countdown}</span>
          </div>
        </div>
      )}

      {/* Floating controls in inline mode */}
      {inline && (
        <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center px-4 gap-2">
          {capturedImg ? (
            <>
              <button
                onClick={handleRetake}
                className="flex-1 flex items-center justify-center gap-1 rounded-full bg-black/75 backdrop-blur-sm border border-white/10 py-2 text-[10px] font-bold text-white hover:bg-black/90 transition-all active:scale-95"
              >
                <RefreshCw className="h-3 w-3" /> Retake
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 flex items-center justify-center gap-1 rounded-full bg-primary py-2 text-[10px] font-bold text-primary-foreground shadow-lg hover:opacity-90 transition-all active:scale-95"
              >
                <Check className="h-3 w-3" /> Use
              </button>
            </>
          ) : (
            <button
              onClick={handleCapture}
              disabled={!!error || !cameraReady || countdown !== null}
              className="flex items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[10px] font-bold text-primary-foreground shadow-lg hover:opacity-90 transition-all active:scale-95 disabled:opacity-40 disabled:scale-100"
            >
              <Camera className="h-3 w-3" />
              {!cameraReady ? "Starting..." : countdown !== null ? "Ready..." : "Capture"}
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (inline) {
    return cameraViewport;
  }

  return (
    <div className="rounded-[20px] border border-border/50 bg-card shadow-2xl shadow-black/10 overflow-hidden w-full max-w-[280px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-gradient-to-r from-card to-muted/30">
        <div className="flex items-center gap-2.5">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10">
            <Aperture className="h-3.5 w-3.5 text-primary" />
          </div>
          <div>
            <h3 className="text-xs font-bold tracking-tight">Identity Capture</h3>
            <p className="text-[10px] text-muted-foreground">Center your face in the guide</p>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="grid h-7 w-7 place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Camera viewport container */}
      <div className="relative aspect-[3/4] w-full bg-black/95 flex items-center justify-center overflow-hidden" style={{ maxHeight: '280px' }}>
        {cameraViewport}
      </div>

      {/* Actions */}
      <div className="p-4 bg-gradient-to-t from-card to-muted/20 border-t border-border/50">
        {capturedImg ? (
          <div className="flex gap-3">
            <button
              onClick={handleRetake}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full border border-border/60 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retake
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 transition-all active:scale-95"
            >
              <Check className="h-3.5 w-3.5" /> Use This Photo
            </button>
          </div>
        ) : (
          <button
            onClick={handleCapture}
            disabled={!!error || !cameraReady || countdown !== null}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-primary py-3 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90 hover:scale-[1.02] transition-all active:scale-95 disabled:opacity-40 disabled:scale-100"
          >
            <Camera className="h-4 w-4" />
            {!cameraReady ? "Starting Camera..." : countdown !== null ? "Get Ready..." : "Capture Selfie"}
          </button>
        )}
      </div>
    </div>
  );
}
