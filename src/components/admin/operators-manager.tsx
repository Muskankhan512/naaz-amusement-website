"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  KeyRound,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";

type RideOption = {
  slug: string;
  name: string;
  nameHi?: string;
};

type OperatorRow = {
  id: string;
  name: string;
  rideSlug: string;
  rideName: string;
  isActive: boolean;
  isWeakPin?: boolean;
  createdAt: string;
  updatedAt: string;
};

export function OperatorsManager() {
  const [operators, setOperators] = useState<OperatorRow[]>([]);
  const [rides, setRides] = useState<RideOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [rideSlug, setRideSlug] = useState("");
  const [pin, setPin] = useState("");

  const [repinId, setRepinId] = useState<string | null>(null);
  const [repinValue, setRepinValue] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOperators = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/operators", { cache: "no-store" });
      if (!res.ok) {
        toast.error("Failed to load ride operators");
        return;
      }
      const data = await res.json();
      setOperators(data.operators || []);
      const loadedRides = (data.rides || []) as RideOption[];
      setRides(loadedRides);
      if (loadedRides.length > 0) {
        setRideSlug((prev) => prev || loadedRides[0].slug);
      }
    } catch {
      toast.error("Failed to load ride operators");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOperators();
  }, [loadOperators]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !rideSlug || !/^\d{6}$/.test(pin.trim())) {
      toast.error("Enter operator name, select a ride, and use a strong 6-digit PIN.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/operators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          rideSlug,
          pin: pin.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to create operator");
        return;
      }
      toast.success(`Operator ${data.name} created`);
      setName("");
      setPin("");
      await loadOperators();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (op: OperatorRow) => {
    setBusyId(op.id);
    try {
      const res = await fetch(`/api/admin/operators/${op.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !op.isActive }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to update operator");
        return;
      }
      toast.success(
        `${op.name} ${data.isActive ? "enabled" : "disabled"}`
      );
      setOperators((prev) =>
        prev.map((row) =>
          row.id === op.id ? { ...row, isActive: Boolean(data.isActive) } : row
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRepin = async (id: string) => {
    if (!/^\d{6}$/.test(repinValue.trim())) {
      toast.error("New PIN poore 6 digits ka hona chahiye.");
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/operators/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: repinValue.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to update PIN");
        return;
      }
      toast.success("Operator PIN updated");
      setOperators((prev) =>
        prev.map((row) =>
          row.id === id ? { ...row, isWeakPin: false } : row
        )
      );
      setRepinId(null);
      setRepinValue("");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl uppercase tracking-wide text-white">
            Ride Operators
          </h2>
          <p className="text-xs text-white/60">
            Create ride-locked scanner logins for ride phones (/scan/login).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOperators()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:border-accent-yellow/50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Create Operator Form */}
      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Operator Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Raju"
            className="h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white placeholder:text-white/30 focus:border-accent-yellow focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Assigned Ride
          </label>
          <select
            value={rideSlug}
            onChange={(e) => setRideSlug(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/15 bg-[#12092E] px-3 text-sm text-white focus:border-accent-yellow focus:outline-none"
          >
            {rides.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/60">
            6-Digit PIN
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            placeholder="482910"
            className="h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 text-sm tracking-widest text-white placeholder:text-white/30 focus:border-accent-yellow focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent-yellow px-4 font-display text-sm uppercase tracking-wider text-deep-purple transition hover:bg-accent-yellow/90 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add Operator
        </button>
      </form>

      {/* Operators List */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-accent-yellow" />
          </div>
        ) : operators.length === 0 ? (
          <div className="py-12 text-center text-sm text-white/50">
            No ride operators added yet. Create one above to unlock /scan/login.
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {operators.map((op) => (
              <div
                key={op.id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{op.name}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-accent-yellow/35 bg-accent-yellow/10 px-2.5 py-0.5 text-[11px] font-semibold text-accent-yellow">
                      <ShieldCheck className="h-3 w-3" />
                      {op.rideName}
                    </span>
                    {op.isActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                        <UserCheck className="h-3 w-3" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
                        <UserX className="h-3 w-3" /> Disabled
                      </span>
                    )}
                    {op.isWeakPin && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                        <AlertTriangle className="h-3 w-3" />
                        PIN kamzor hai, badlo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-white/45">
                    Locked slug: <code className="text-white/65">{op.rideSlug}</code>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {repinId === op.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={repinValue}
                        onChange={(e) =>
                          setRepinValue(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="New PIN"
                        className="h-9 w-28 rounded-lg border border-white/20 bg-black/40 px-2.5 text-xs tracking-widest text-white focus:border-accent-yellow focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busyId === op.id}
                        onClick={() => void handleSaveRepin(op.id)}
                        className="h-9 rounded-lg bg-accent-yellow px-3 text-xs font-bold text-deep-purple"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRepinId(null);
                          setRepinValue("");
                        }}
                        className="h-9 rounded-lg border border-white/15 px-2.5 text-xs text-white/70"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRepinId(op.id);
                        setRepinValue("");
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 hover:border-accent-yellow/40"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-accent-yellow" />
                      Re-PIN
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === op.id}
                    onClick={() => void handleToggleActive(op)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                      op.isActive
                        ? "border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20"
                        : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {op.isActive ? "Disable" : "Enable"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
