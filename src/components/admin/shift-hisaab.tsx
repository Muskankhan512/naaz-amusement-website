"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Banknote, Loader2, PlusCircle, RefreshCw } from "lucide-react";

type ShiftCollection = {
  id: string;
  amountPaise: number;
  note: string;
  collectedAt: string;
  collectedBy: string;
};

type ShiftRow = {
  id: string;
  counterStaffName: string;
  status: string;
  startedAt: string;
  closedAt: string | null;
  expectedCashPaise: number;
  collectedTotalPaise: number;
  netExpectedCashPaise: number;
  countedCashPaise: number | null;
  cashDifferencePaise: number | null;
  upiPaise: number;
  salesCount: number;
  collections: ShiftCollection[];
};

export function ShiftHisaab() {
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [collectShiftId, setCollectShiftId] = useState<string | null>(null);
  const [amountRupees, setAmountRupees] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadShifts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shifts", { cache: "no-store" });
      if (!res.ok) {
        toast.error("Failed to load shifts");
        return;
      }
      const data = await res.json();
      setShifts(data.shifts || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadShifts();
  }, [loadShifts]);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectShiftId || Number(amountRupees) <= 0) {
      toast.error("Enter valid cash amount collected.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/shifts/${collectShiftId}/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountRupees: Number(amountRupees),
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to save collection");
        return;
      }
      toast.success("Cash collected by owner recorded");
      setCollectShiftId(null);
      setAmountRupees("");
      setNote("");
      await loadShifts();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl uppercase tracking-wide text-white">
            Shift Hisaab
          </h2>
          <p className="text-xs text-white/60">
            Expected vs counted cash per counter shift, plus mid-day owner cash collections.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadShifts()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:border-accent-yellow/50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-accent-yellow" />
        </div>
      ) : shifts.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] py-12 text-center text-sm text-white/50">
          Abhi tak koi counter shift start nahi hui hai.
        </div>
      ) : (
        <div className="space-y-4">
          {shifts.map((shift) => {
            const diff = shift.cashDifferencePaise;
            const hasMismatch = diff !== null && diff !== 0;

            return (
              <div
                key={shift.id}
                className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xl text-white">
                        {shift.counterStaffName}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          shift.status === "open"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-white/70"
                        }`}
                      >
                        {shift.status}
                      </span>
                      {hasMismatch && (
                        <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-red-300">
                          Mismatch: ₹{Math.round(diff! / 100)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-white/55">
                      Started: {new Date(shift.startedAt).toLocaleString("en-IN")}
                      {shift.closedAt
                        ? ` · Closed: ${new Date(shift.closedAt).toLocaleString(
                            "en-IN"
                          )}`
                        : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCollectShiftId(
                        collectShiftId === shift.id ? null : shift.id
                      );
                      setAmountRupees("");
                      setNote("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-accent-yellow/40 bg-accent-yellow/10 px-3.5 py-2 text-xs font-semibold text-accent-yellow hover:bg-accent-yellow hover:text-deep-purple"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Cash Collected by Owner
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                    <p className="text-[10px] uppercase text-white/50">
                      Cash Sales
                    </p>
                    <p className="mt-1 font-mono-ibm text-lg font-bold text-white">
                      ₹{Math.round(shift.expectedCashPaise / 100)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                    <p className="text-[10px] uppercase text-white/50">
                      Owner Collected
                    </p>
                    <p className="mt-1 font-mono-ibm text-lg font-bold text-amber-300">
                      ₹{Math.round(shift.collectedTotalPaise / 100)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                    <p className="text-[10px] uppercase text-white/50">
                      Net Expected
                    </p>
                    <p className="mt-1 font-mono-ibm text-lg font-bold text-sky-300">
                      ₹{Math.round(shift.netExpectedCashPaise / 100)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                    <p className="text-[10px] uppercase text-white/50">
                      Counted Cash
                    </p>
                    <p className="mt-1 font-mono-ibm text-lg font-bold text-emerald-300">
                      {shift.countedCashPaise !== null
                        ? `₹${Math.round(shift.countedCashPaise / 100)}`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                    <p className="text-[10px] uppercase text-white/50">
                      UPI Sales ({shift.salesCount} total)
                    </p>
                    <p className="mt-1 font-mono-ibm text-lg font-bold text-purple-300">
                      ₹{Math.round(shift.upiPaise / 100)}
                    </p>
                  </div>
                </div>

                {collectShiftId === shift.id && (
                  <form
                    onSubmit={handleCollect}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-accent-yellow/30 bg-black/30 p-4 sm:grid-cols-3 sm:items-end"
                  >
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-white/60">
                        Amount Collected (Rs)
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={amountRupees}
                        onChange={(e) => setAmountRupees(e.target.value)}
                        placeholder="e.g. 2000"
                        className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-white/60">
                        Note (optional)
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Afternoon cash pickup"
                        className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="h-9 rounded-lg bg-accent-yellow px-4 text-xs font-bold uppercase text-deep-purple"
                    >
                      {saving ? "Saving..." : "Save Collection"}
                    </button>
                  </form>
                )}

                {shift.collections.length > 0 && (
                  <div className="space-y-1.5 border-t border-white/10 pt-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/55">
                      <Banknote className="h-3.5 w-3.5 text-accent-yellow" />
                      Cash Collected by Owner History
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {shift.collections.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/80"
                        >
                          ₹{Math.round(c.amountPaise / 100)} ·{" "}
                          {new Date(c.collectedAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {c.note ? ` (${c.note})` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
