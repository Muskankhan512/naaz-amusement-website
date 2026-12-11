"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Gift, Loader2, RefreshCw, XOctagon } from "lucide-react";

type RideOpt = {
  slug: string;
  name: string;
};

type SaleRow = {
  id: string;
  passToken: string;
  items: { rideSlug: string; rideName: string; quantity: number }[];
  totalPaise: number;
  paymentMode: string;
  source: string;
  counterStaffName: string;
  note: string;
  status: string;
  cancelReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
};

export function SalesAndFreePass({ rides }: { rides: RideOpt[] }) {
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [totalRupees, setTotalRupees] = useState("0");
  const [note, setNote] = useState("");
  const [creating, setCreating] = useState(false);
  const [generatedPass, setGeneratedPass] = useState<{
    qrCode: string;
    passUrl: string;
  } | null>(null);

  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/sales", { cache: "no-store" });
      if (!res.ok) {
        toast.error("Failed to load sales");
        return;
      }
      const data = await res.json();
      setSales(data.sales || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const handleCreateFreePass = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = Object.entries(selectedQty)
      .filter(([, q]) => q > 0)
      .map(([rideSlug, quantity]) => ({ rideSlug, quantity }));
    if (items.length === 0) {
      toast.error("Kam se kam 1 ticket chuno");
      return;
    }
    if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity > 20)) {
      toast.error("Ek ride par 20 se zyada ticket nahi mil sakte.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/free-pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          totalRupees: Number(totalRupees || 0),
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to generate pass");
        return;
      }
      toast.success("Admin free/discounted pass created");
      setGeneratedPass({ qrCode: data.qrCode, passUrl: data.passUrl });
      setSelectedQty({});
      setTotalRupees("0");
      setNote("");
      await loadSales();
    } finally {
      setCreating(false);
    }
  };

  const handleCancelSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelId || cancelReason.trim().length < 3) {
      toast.error("Please enter a reason (min 3 characters).");
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch(`/api/admin/sales/${cancelId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(data?.message || "Failed to cancel sale");
        return;
      }
      toast.success("Sale cancelled and pass invalidated");
      setCancelId(null);
      setCancelReason("");
      await loadSales();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Free / Discounted Pass Generator */}
      <div className="space-y-4 rounded-2xl border border-accent-yellow/30 bg-white/[0.03] p-5">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5 text-accent-yellow" />
          <h2 className="font-display text-2xl uppercase tracking-wide text-white">
            Free Pass (Admin Only)
          </h2>
        </div>
        <p className="text-xs text-white/60">
          Issue complimentary (Rs 0) or discounted passes directly from admin. Counter staff cannot issue free or discounted passes.
        </p>

        <form onSubmit={handleCreateFreePass} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {rides.map((r) => (
              <div
                key={r.slug}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2"
              >
                <span className="text-xs font-medium text-white">{r.name}</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={selectedQty[r.slug] || 0}
                  onChange={(e) =>
                    setSelectedQty((prev) => ({
                      ...prev,
                      [r.slug]: Math.max(0, Number(e.target.value || 0)),
                    }))
                  }
                  className="h-8 w-14 rounded-lg border border-white/15 bg-black/40 text-center text-xs text-white"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                Amount Charged (Rs, 0 = Free)
              </label>
              <input
                type="number"
                min={0}
                value={totalRupees}
                onChange={(e) => setTotalRupees(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                Reason / Guest Note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. VIP Guest / Family"
                className="h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="h-10 rounded-xl bg-accent-yellow px-4 font-display text-sm uppercase tracking-wider text-deep-purple"
            >
              {creating ? "Creating..." : "Create Free Pass"}
            </button>
          </div>
        </form>

        {generatedPass && (
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4">
            <img
              src={generatedPass.qrCode}
              alt="Generated Pass QR"
              className="h-28 w-28 rounded-lg bg-white p-1.5"
            />
            <div className="space-y-1 text-xs">
              <p className="font-bold text-emerald-300">Pass Generated!</p>
              <a
                href={generatedPass.passUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-yellow underline"
              >
                Open Customer Pass Link ({generatedPass.passUrl})
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Sales Ledger & Admin Cancel */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl uppercase tracking-wide text-white">
              Counter &amp; Free Sales Log
            </h3>
            <p className="text-xs text-white/55">
              Append-only ledger. Only Admin can cancel a sale (cancelling voids its QR pass).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSales()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-white/80"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-accent-yellow" />
            </div>
          ) : sales.length === 0 ? (
            <div className="py-12 text-center text-sm text-white/50">
              No sales recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {sales.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-ibm text-sm font-bold text-accent-yellow">
                        ₹{Math.round(s.totalPaise / 100)}
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-white/85">
                        {s.paymentMode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          s.status === "cancelled"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {s.status}
                      </span>
                      <span className="text-xs text-white/60">
                        by {s.counterStaffName || "Admin"} ·{" "}
                        {new Date(s.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-xs text-white/75">
                      {s.items
                        .map((i) => `${i.rideName} ×${i.quantity}`)
                        .join(", ")}
                      {s.note ? ` · Note: ${s.note}` : ""}
                    </p>
                    {s.status === "cancelled" && s.cancelReason && (
                      <p className="text-xs text-red-300">
                        Cancelled reason: {s.cancelReason}
                      </p>
                    )}
                  </div>

                  {s.status === "completed" && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelId(s.id);
                        setCancelReason("");
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 text-xs font-medium text-red-200 hover:bg-red-500/20"
                    >
                      <XOctagon className="h-3.5 w-3.5" />
                      Cancel Sale
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cancel Sale Reason Modal */}
      {cancelId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
          <form
            onSubmit={handleCancelSale}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-white/15 bg-deep-purple p-6 shadow-2xl"
          >
            <h3 className="font-display text-xl uppercase text-white">
              Cancel Sale &amp; Void Pass
            </h3>
            <p className="text-xs text-white/65">
              Enter cancellation reason (logged permanently). Linked QR pass will immediately stop working.
            </p>
            <input
              type="text"
              required
              autoFocus
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason (e.g. Wrong ride selected)"
              className="h-10 w-full rounded-xl border border-white/20 bg-black/30 px-3 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelId(null)}
                className="h-9 rounded-lg border border-white/15 px-3 text-xs text-white/75"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-bold text-white"
              >
                {cancelling ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
