"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  KeyRound,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  UserCheck,
  UserX,
} from "lucide-react";

type StaffRow = {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

export function CounterStaffManager() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [pin, setPin] = useState("");

  const [repinId, setRepinId] = useState<string | null>(null);
  const [repinValue, setRepinValue] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/counter-staff", { cache: "no-store" });
      if (!res.ok) {
        toast.error("Failed to load counter staff");
        return;
      }
      const data = await res.json();
      setStaff(data.staff || []);
    } catch {
      toast.error("Failed to load counter staff");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^\d{6}$/.test(pin.trim())) {
      toast.error("Enter staff name and a 6-digit PIN.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/counter-staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), pin: pin.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to create counter staff");
        return;
      }
      toast.success(`Counter staff ${data.name} created`);
      setName("");
      setPin("");
      await loadStaff();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (row: StaffRow) => {
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/counter-staff/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to update counter staff");
        return;
      }
      toast.success(`${row.name} ${data.isActive ? "enabled" : "disabled"}`);
      setStaff((prev) =>
        prev.map((s) =>
          s.id === row.id ? { ...s, isActive: Boolean(data.isActive) } : s
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRepin = async (id: string) => {
    if (!/^\d{6}$/.test(repinValue.trim())) {
      toast.error("New PIN must be 6 digits.");
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/counter-staff/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: repinValue.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to update PIN");
        return;
      }
      toast.success("Counter staff PIN updated");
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
            Counter Staff
          </h2>
          <p className="text-xs text-white/60">
            Create counter staff logins for /counter/login (6-digit PIN; trivial PINs like 123456 blocked in production).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadStaff()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:border-accent-yellow/50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:grid-cols-3 sm:items-end"
      >
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/60">
            Staff Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Imran"
            className="h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white placeholder:text-white/30 focus:border-accent-yellow focus:outline-none"
          />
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
          Add Counter Staff
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-accent-yellow" />
          </div>
        ) : staff.length === 0 ? (
          <div className="py-12 text-center text-sm text-white/50">
            No counter staff created yet.
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {staff.map((row) => (
              <div
                key={row.id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-white">{row.name}</span>
                  {row.isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      <UserCheck className="h-3 w-3" /> Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
                      <UserX className="h-3 w-3" /> Disabled
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {repinId === row.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={repinValue}
                        onChange={(e) =>
                          setRepinValue(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="6-digit PIN"
                        className="h-9 w-28 rounded-lg border border-white/20 bg-black/40 px-2.5 text-xs tracking-widest text-white focus:border-accent-yellow focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void handleSaveRepin(row.id)}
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
                        setRepinId(row.id);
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
                    disabled={busyId === row.id}
                    onClick={() => void handleToggleActive(row)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                      row.isActive
                        ? "border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20"
                        : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {row.isActive ? "Disable" : "Enable"}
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
