"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, Ticket } from "lucide-react";

export default function CounterLoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/counter/session", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          router.replace("/counter");
          return;
        }
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !pin.trim()) {
      setError("Naam aur PIN dono bharein.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/counter/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), pin: pin.trim() }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        router.replace("/counter");
        return;
      }

      setError(data?.message || "Galat naam ya PIN. Dobara try karein.");
    } catch {
      setError("Network error. Dobara koshish karein.");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B061C] text-white">
        <Loader2 className="h-10 w-10 animate-spin text-accent-yellow" />
      </div>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center bg-[#0B061C] px-5 py-8 text-white">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-yellow/40 bg-accent-yellow/15 text-accent-yellow">
            <Ticket className="h-9 w-9" />
          </div>
          <h1 className="font-display text-4xl tracking-wide text-white">
            COUNTER LOGIN
          </h1>
          <p className="mt-1.5 text-sm text-white/70">
            Apna Naam aur 6-digit PIN daal kar counter kholein
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-white/15 bg-white/[0.04] p-6 shadow-2xl"
        >
          <div>
            <label
              htmlFor="staff-name"
              className="mb-2 block text-base font-semibold text-white"
            >
              Staff Naam
            </label>
            <input
              id="staff-name"
              type="text"
              autoComplete="username"
              autoCapitalize="words"
              placeholder="Jaise: Imran"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              className="h-14 w-full rounded-2xl border border-white/20 bg-black/30 px-4 text-lg font-medium text-white placeholder:text-white/35 focus:border-accent-yellow focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="staff-pin"
              className="mb-2 block text-base font-semibold text-white"
            >
              6-Digit PIN
            </label>
            <input
              id="staff-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoComplete="current-password"
              placeholder="••••••"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              disabled={loading}
              className="h-14 w-full rounded-2xl border border-white/20 bg-black/30 px-4 text-center text-2xl font-bold tracking-[0.45em] text-white placeholder:text-white/35 focus:border-accent-yellow focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-400/40 bg-red-500/20 px-4 py-3 text-center text-sm font-semibold text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-accent-yellow font-display text-2xl tracking-wider text-[#0B061C] shadow-lg transition active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin" />
                RUKIYE...
              </>
            ) : (
              <>
                <ShieldCheck className="h-6 w-6" />
                CHALU KAREIN
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
