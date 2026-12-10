"use client";

import { use, useEffect, useState } from "react";
import { CheckCircle2, Loader2, Ticket, XCircle } from "lucide-react";

type PassItem = {
  rideSlug: string;
  rideName: string;
  total: number;
  used: number;
  remaining: number;
};

type PassPayload = {
  passId: string;
  status: string;
  qrCode: string;
  items: PassItem[];
};

export default function CustomerPassPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [pass, setPass] = useState<PassPayload | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/passes/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          setError(true);
          return;
        }
        const data = (await res.json()) as PassPayload;
        setPass(data);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B061C] text-white">
        <Loader2 className="h-10 w-10 animate-spin text-accent-yellow" />
      </div>
    );
  }

  if (error || !pass) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0B061C] px-6 text-center text-white">
        <XCircle className="mb-4 h-16 w-16 text-red-400" />
        <h1 className="font-display text-3xl">PASS NAHI MILA</h1>
        <p className="mt-2 text-sm text-white/70">
          Yeh pass link galat hai ya cancel ho chuka hai.
        </p>
      </main>
    );
  }

  const isInvalid = pass.status === "Void" || pass.status === "Expired";

  return (
    <main className="min-h-dvh bg-[#0B061C] px-4 py-8 text-white">
      <div className="mx-auto max-w-md space-y-6 text-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-yellow">
            NAAZ AMUSEMENT PASS
          </p>
          <h1 className="mt-1 font-display text-4xl tracking-wide text-white">
            RIDE TICKET PASS
          </h1>
          <p className="mt-1 font-mono-ibm text-xs text-white/50">
            {pass.passId}
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${
            isInvalid
              ? "bg-red-500/20 text-red-300"
              : "bg-emerald-500/20 text-emerald-300"
          }`}
        >
          {isInvalid ? (
            <>
              <XCircle className="h-4 w-4" />
              {pass.status === "Void" ? "PASS CANCELLED" : "PASS EXPIRED"}
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              VALID PASS
            </>
          )}
        </div>

        <div className="rounded-3xl border-4 border-accent-yellow bg-white p-5 shadow-2xl">
          <img
            src={pass.qrCode}
            alt="Naaz Amusement Ride Pass QR"
            className={`mx-auto h-64 w-64 object-contain ${
              isInvalid ? "opacity-30 grayscale" : ""
            }`}
          />
        </div>

        <div className="space-y-3 rounded-3xl border border-white/15 bg-white/[0.04] p-5 text-left">
          <h2 className="flex items-center gap-2 font-display text-xl tracking-wide text-accent-yellow">
            <Ticket className="h-5 w-5" />
            BAAKI RIDES
          </h2>

          {pass.items.map((item) => (
            <div
              key={item.rideSlug}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3"
            >
              <div>
                <p className="font-semibold text-white">{item.rideName}</p>
                <p className="text-xs text-white/50">
                  Total {item.total} · Used {item.used}
                </p>
              </div>
              <span
                className={`rounded-xl px-3 py-1.5 font-mono-ibm text-sm font-bold ${
                  item.remaining > 0 && !isInvalid
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-white/10 text-white/45"
                }`}
              >
                {item.remaining} baaki
              </span>
            </div>
          ))}
        </div>

        <p className="text-xs text-white/50">
          Ride gate par yeh QR code operator ke phone par dikhayein.
        </p>
      </div>
    </main>
  );
}
