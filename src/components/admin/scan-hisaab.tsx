"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  Loader2,
  RefreshCw,
  Smartphone,
} from "lucide-react";

type OperatorScanStat = {
  operatorId: string;
  operatorName: string;
  scanned: number;
  failed: number;
};

type RideScanStat = {
  rideSlug: string;
  rideName: string;
  counterSold: number;
  onlineSold: number;
  totalSold: number;
  totalScanned: number;
  totalFailed: number;
  difference: number;
  highMismatch: boolean;
  operators: OperatorScanStat[];
};

type ScanStatsPayload = {
  dateIst: string;
  totalScannedToday: number;
  totalSoldToday: number;
  moneySummary?: {
    cashPaise: number;
    upiPaise: number;
    onlinePaise: number;
    totalCollectedPaise: number;
  };
  byRide: RideScanStat[];
};

export function ScanHisaab() {
  const [stats, setStats] = useState<ScanStatsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/scan-stats", { cache: "no-store" });
      if (!res.ok) {
        toast.error("Failed to load today's scan summary");
        return;
      }
      const data = (await res.json()) as ScanStatsPayload;
      setStats(data);
    } catch {
      toast.error("Failed to load today's scan summary");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const cashRs = Math.round((stats?.moneySummary?.cashPaise || 0) / 100);
  const upiRs = Math.round((stats?.moneySummary?.upiPaise || 0) / 100);
  const onlineRs = Math.round((stats?.moneySummary?.onlinePaise || 0) / 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl uppercase tracking-wide text-white">
            Aaj ka Hisaab
          </h2>
          <p className="text-xs text-white/60">
            Today&apos;s Sold (Counter + Online) vs Scanned tickets ({stats?.dateIst || "IST"}) &amp; Cash vs UPI totals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStats()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:border-accent-yellow/50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Money & Ticket Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-accent-yellow/25 bg-accent-yellow/[0.06] p-4">
          <div className="flex items-center justify-between text-[11px] uppercase text-white/60">
            <span>Sold / Scanned</span>
            <BarChart3 className="h-4 w-4 text-accent-yellow" />
          </div>
          <p className="mt-2 font-mono-ibm text-2xl font-bold text-accent-yellow">
            {stats?.totalSoldToday ?? 0} / {stats?.totalScannedToday ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-4">
          <div className="flex items-center justify-between text-[11px] uppercase text-emerald-200/80">
            <span>Counter Cash</span>
            <Banknote className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2 font-mono-ibm text-2xl font-bold text-emerald-300">
            ₹{cashRs.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-400/25 bg-sky-500/[0.06] p-4">
          <div className="flex items-center justify-between text-[11px] uppercase text-sky-200/80">
            <span>Counter UPI</span>
            <Smartphone className="h-4 w-4 text-sky-300" />
          </div>
          <p className="mt-2 font-mono-ibm text-2xl font-bold text-sky-300">
            ₹{upiRs.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-400/25 bg-purple-500/[0.06] p-4">
          <div className="flex items-center justify-between text-[11px] uppercase text-purple-200/80">
            <span>Online Sales</span>
            <Smartphone className="h-4 w-4 text-purple-300" />
          </div>
          <p className="mt-2 font-mono-ibm text-2xl font-bold text-purple-300">
            ₹{onlineRs.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Ride Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-accent-yellow" />
          </div>
        ) : !stats || stats.byRide.length === 0 ? (
          <div className="py-12 text-center text-sm text-white/50">
            Aaj abhi tak koi ticket sale ya scan record nahi hua hai.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase tracking-wider text-white/55">
                <tr>
                  <th className="px-5 py-3.5">Ride</th>
                  <th className="px-5 py-3.5">Sold (Counter + Online)</th>
                  <th className="px-5 py-3.5">Scanned</th>
                  <th className="px-5 py-3.5">Difference</th>
                  <th className="px-5 py-3.5">Per Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {stats.byRide.map((ride) => (
                  <tr key={ride.rideSlug} className="align-top">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">
                        {ride.rideName}
                      </div>
                      <div className="text-[11px] text-white/45">
                        {ride.rideSlug}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono-ibm text-base font-bold text-white">
                        {ride.totalSold}
                      </span>
                      <div className="text-[11px] text-white/50">
                        Counter {ride.counterSold} + Online {ride.onlineSold}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono-ibm text-lg font-bold text-emerald-300">
                        {ride.totalScanned}
                      </span>
                      {ride.totalFailed > 0 && (
                        <span className="ml-2 text-xs text-red-300/80">
                          ({ride.totalFailed} rejected)
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono-ibm text-base font-bold ${
                            ride.highMismatch
                              ? "text-red-300"
                              : "text-white/80"
                          }`}
                        >
                          {ride.difference >= 0
                            ? `+${ride.difference}`
                            : ride.difference}
                        </span>
                        {ride.highMismatch && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-red-400/40 bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-red-200">
                            <AlertTriangle className="h-3 w-3" />
                            Red Flag
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {ride.operators.length === 0 ? (
                          <span className="text-xs text-white/40">—</span>
                        ) : (
                          ride.operators.map((op) => (
                            <span
                              key={op.operatorId}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/85"
                            >
                              <span>{op.operatorName}:</span>
                              <strong className="font-mono-ibm text-accent-yellow">
                                {op.scanned}
                              </strong>
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
