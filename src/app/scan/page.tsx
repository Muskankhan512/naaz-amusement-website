"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Html5Qrcode } from "html5-qrcode";
import {
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Volume2,
  XCircle,
} from "lucide-react";

type OperatorSession = {
  id: string;
  name: string;
  rideSlug: string;
  rideName: string;
};

type ScanOutcome =
  | { kind: "green"; rideName: string; remaining: number }
  | { kind: "red"; reasonText: string };

const REASON_LABELS: Record<string, string> = {
  no_tickets_left: "Ticket khatam",
  wrong_ride: "Galat ride",
  expired: "Pass expire ho gaya",
  invalid: "Pass galat hai",
};

const RESET_DELAY_MS = 2000;

export default function RideScannerPage() {
  const router = useRouter();
  const [operator, setOperator] = useState<OperatorSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [soundMutedHint, setSoundMutedHint] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const busyRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    setSoundMutedHint(audioCtxRef.current.state === "suspended");
    return audioCtxRef.current;
  }, []);

  const playSound = useCallback(
    (type: "green" | "red") => {
      const ctx = ensureAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const playTone = (
        freq: number,
        startOffset: number,
        duration: number,
        wave: OscillatorType,
        volume: number
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(volume, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(
          0.01,
          now + startOffset + duration
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.02);
      };

      if (type === "green") {
        // Loud bright two-note success chime
        playTone(880, 0, 0.14, "sine", 0.75);
        playTone(1318, 0.14, 0.25, "sine", 0.8);
      } else {
        // Distinct loud low double-buzz + vibration
        playTone(210, 0, 0.18, "sawtooth", 0.75);
        playTone(155, 0.21, 0.28, "sawtooth", 0.8);
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([260, 100, 260]);
        }
      }
    },
    [ensureAudioContext]
  );

  // Verify operator session on mount
  useEffect(() => {
    let active = true;
    fetch("/api/scan/session", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          router.replace("/scan/login");
          return;
        }
        const data = await res.json();
        if (data?.authenticated && data?.operator) {
          setOperator(data.operator);
          setCheckingAuth(false);
        } else {
          router.replace("/scan/login");
        }
      })
      .catch(() => {
        if (active) router.replace("/scan/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleDecodedToken = useCallback(
    async (decodedText: string) => {
      if (busyRef.current) return;
      busyRef.current = true;

      try {
        const res = await fetch("/api/scan/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: decodedText.trim() }),
        });

        if (res.status === 401) {
          router.replace("/scan/login");
          return;
        }

        const data = await res.json().catch(() => null);
        if (data?.ok) {
          playSound("green");
          setOutcome({
            kind: "green",
            rideName: String(data.rideName || operator?.rideName || ""),
            remaining: Number(data.remaining ?? 0),
          });
        } else {
          playSound("red");
          const reasonKey = String(data?.reason || "invalid");
          setOutcome({
            kind: "red",
            reasonText: REASON_LABELS[reasonKey] || "Pass galat hai",
          });
        }
      } catch {
        playSound("red");
        setOutcome({
          kind: "red",
          reasonText: "Network band hai",
        });
      }

      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setOutcome(null);
        busyRef.current = false;
      }, RESET_DELAY_MS);
    },
    [operator?.rideName, playSound, router]
  );

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraReady(false);

    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // ignore cleanup error
      }
      scannerRef.current = null;
    }

    const container = document.getElementById("ride-qr-reader");
    if (!container) return;
    container.innerHTML = "";

    const qr = new Html5Qrcode("ride-qr-reader");
    scannerRef.current = qr;

    try {
      await qr.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          void handleDecodedToken(decodedText);
        },
        () => {
          // ignore per-frame miss
        }
      );
      setCameraReady(true);
    } catch {
      setCameraError(
        "Camera chalu nahi ho paya. Browser permission allow karein."
      );
    }
  }, [handleDecodedToken]);

  useEffect(() => {
    if (!operator) return;
    void startCamera();

    return () => {
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        Promise.resolve()
          .then(() => (instance.isScanning ? instance.stop() : undefined))
          .then(() => instance.clear())
          .catch(() => {});
      }
    };
  }, [operator, startCamera]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/scan/logout", { method: "POST" });
    } finally {
      router.replace("/scan/login");
    }
  };

  if (checkingAuth || !operator) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B061C] text-white">
        <Loader2 className="h-12 w-12 animate-spin text-accent-yellow" />
      </div>
    );
  }

  return (
    <div
      onClick={ensureAudioContext}
      className="relative flex min-h-dvh flex-col justify-between bg-[#0B061C] text-white select-none"
    >
      {/* Top Bar: Giant Ride Name so operator always sees locked ride */}
      <header className="border-b border-white/15 bg-[#12092E] px-4 py-4 text-center shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-yellow">
          LOCKED RIDE · {operator.name}
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl tracking-wide text-white uppercase">
          {operator.rideName}
        </h1>
      </header>

      {/* Main Camera Viewport */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        {soundMutedHint && (
          <button
            type="button"
            onClick={ensureAudioContext}
            className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent-yellow/40 bg-accent-yellow/15 px-4 py-2 text-sm font-semibold text-accent-yellow"
          >
            <Volume2 className="h-4 w-4" />
            Awaz chalu karne ke liye tap karein
          </button>
        )}

        <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border-4 border-accent-yellow/60 bg-black shadow-2xl">
          <div id="ride-qr-reader" className="min-h-[300px] w-full" />

          {!cameraReady && !cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80">
              <Loader2 className="h-10 w-10 animate-spin text-accent-yellow" />
              <p className="text-base font-semibold text-white/80">
                Camera khul raha hai...
              </p>
            </div>
          )}

          {cameraError && (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 p-6 text-center">
              <Camera className="h-14 w-14 text-red-400" />
              <p className="text-base font-semibold text-red-200">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="rounded-2xl bg-accent-yellow px-6 py-4 font-display text-xl text-[#0B061C]"
              >
                CAMERA CHALU KAREIN
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-lg font-semibold text-white/85">
          QR Code camera ke saamne rakhein
        </p>
      </main>

      {/* Bottom Logout Button (confirmation required) */}
      <footer className="border-t border-white/10 bg-[#12092E]/80 px-4 py-4">
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="mx-auto flex h-14 w-full max-w-sm items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-white/5 font-display text-xl tracking-wider text-white/85 transition active:bg-white/15"
        >
          <LogOut className="h-5 w-5" />
          LOGOUT
        </button>
      </footer>

      {/* Full-Screen GREEN / RED Scan Result Overlay */}
      {outcome && (
        <div
          role="status"
          aria-live="assertive"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center text-white ${
            outcome.kind === "green" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {outcome.kind === "green" ? (
            <>
              <CheckCircle2 className="h-36 w-36 drop-shadow-xl" strokeWidth={2.5} />
              <p className="mt-6 font-display text-7xl sm:text-8xl tracking-wider">
                CHALO
              </p>
              <p className="mt-4 rounded-2xl bg-black/25 px-6 py-3 text-3xl font-bold">
                Ab {outcome.remaining} baaki
              </p>
            </>
          ) : (
            <>
              <XCircle className="h-36 w-36 drop-shadow-xl" strokeWidth={2.5} />
              <p className="mt-6 font-display text-5xl sm:text-6xl tracking-wide uppercase">
                {outcome.reasonText}
              </p>
            </>
          )}
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-sm">
          <div className="w-full max-w-sm space-y-5 rounded-3xl border border-white/20 bg-[#150B33] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl text-white">LOGOUT KAREIN?</h2>
            <p className="text-base text-white/75">
              {operator.rideName} scanner se bahar nikalna hai?
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                disabled={loggingOut}
                className="h-14 rounded-2xl border border-white/20 bg-white/10 font-display text-xl text-white"
              >
                NAHI
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="h-14 rounded-2xl bg-red-600 font-display text-xl text-white"
              >
                {loggingOut ? "..." : "HAAN"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        #ride-qr-reader video {
          width: 100% !important;
          height: auto !important;
          object-fit: cover;
        }
      `}</style>
    </div>
  );
}
