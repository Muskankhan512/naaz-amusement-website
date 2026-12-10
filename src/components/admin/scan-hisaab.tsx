"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BarChart3, Loader2, RefreshCw } from "lucide-react";

type OperatorScanStat = {
  operatorId: string;
  operatorName: string;
  scanned: number;
  failed: number;
};

type RideScanStat = {
  rideSlug: string;
  rideName: string;
  totalScanned: number;
  totalFailed: number;
  operators: OperatorScanStat[];
};

type ScanStatsPayload = {
  dateIst: string;
  totalScannedToday: number;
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl uppercase tracking-wide text-white">
            Aaj ka Hisaab
          </h2>
          <p className="text-xs text-white/60">
            Today&apos;s ride-by-ride scanned tickets ({stats?.dateIst || "IST"}) per operator.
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

      {/* Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent-yellow/25 bg-accent-yellow/[0.06] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-yellow/20 text-accent-yellow">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              Total Tickets Scanned Today
            </p>
            <p className="font-mono-ibm text-3xl font-bold text-accent-yellow">
              {stats?.totalScannedToday ?? 0}
            </p>
          </div>
        </div>
        <p className="text-xs text-white/55">
          Sold vs scanned reconciliation will arrive in Phase 2.
        </p>
      </div>

      {/* Ride Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-accent-yellow" />
          </div>
        ) : !stats || stats.byRide.length === 0 ? (
          <div className="py-12 text-center text-sm text-white/50">
            Aaj abhi tak koi ride ticket scan nahi hua hai.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase tracking-wider text-white/55">
                <tr>
                  <th className="px-5 py-3.5">Ride</th>
                  <th className="px-5 py-3.5">Tickets Scanned Today</th>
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
                      <div className="flex flex-wrap gap-2">
                        {ride.operators.map((op) => (
                          <span
                            key={op.operatorId}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/85"
                          >
                            <span>{op.operatorName}:</span>
                            <strong className="font-mono-ibm text-accent-yellow">
                              {op.scanned}
                            </strong>
                          </span>
                        ))}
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
