"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Edit3,
  Loader2,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatRupees,
  paiseToRupeesInput,
  parseRupeesToPaise,
  type LabourAttendanceStatus,
  type LabourHisaabSummary,
  type LabourIdType,
  type LabourPayType,
  type LabourPaymentMode,
  type LabourTotalsSummary,
  type LabourTransactionType,
} from "@/lib/labour-hisaab";
import { cn } from "@/lib/utils";

type LabourWorkerItem = {
  id: string;
  name: string;
  phone: string;
  role: string;
  payType: LabourPayType;
  ratePaise: number;
  isActive: boolean;
  idType: LabourIdType;
  idLast4: string;
  idVerifiedBy: string;
  idVerifiedAt: string | null;
  hisaab: LabourHisaabSummary;
};

type LabourAttendanceItem = {
  id: string;
  workerId: string;
  workerName: string;
  date: string;
  location: string;
  status: LabourAttendanceStatus;
  note: string;
};

type LabourTransactionItem = {
  id: string;
  workerId: string;
  workerName: string;
  type: LabourTransactionType;
  amountPaise: number;
  date: string;
  location: string;
  mode: LabourPaymentMode;
  note: string;
};

type SubTab = "list" | "haazri" | "payments";

const ID_TYPE_LABELS: Record<LabourIdType, string> = {
  "": "Not Checked",
  aadhaar: "Aadhaar",
  pan: "PAN Card",
  voter: "Voter ID",
  driving_license: "Driving License",
  other: "Other ID",
};

const todayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatDateShort = (isoOrDate: string | null) => {
  if (!isoOrDate) return "";
  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return isoOrDate;
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const emptyWorkerForm = {
  name: "",
  phone: "",
  role: "",
  payType: "daily" as LabourPayType,
  rateRupees: "",
  isActive: true,
  idType: "" as LabourIdType,
  idLast4: "",
};

export function LabourManager() {
  const [subTab, setSubTab] = useState<SubTab>("list");
  const [workers, setWorkers] = useState<LabourWorkerItem[]>([]);
  const [attendances, setAttendances] = useState<LabourAttendanceItem[]>([]);
  const [transactions, setTransactions] = useState<LabourTransactionItem[]>([]);
  const [totals, setTotals] = useState<LabourTotalsSummary>({
    totalWorkers: 0,
    activeWorkers: 0,
    totalEarnedPaise: 0,
    totalAdvancePaise: 0,
    totalPaymentPaise: 0,
    totalGivenPaise: 0,
    totalBalancePaise: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // Worker add/edit modal
  const [workerModalOpen, setWorkerModalOpen] = useState(false);
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);
  const [workerForm, setWorkerForm] = useState(emptyWorkerForm);

  // Quick attendance form state
  const [attDate, setAttDate] = useState(todayStr());
  const [attLocation, setAttLocation] = useState("");
  const [attSearch, setAttSearch] = useState("");
  const [editingAtt, setEditingAtt] = useState<LabourAttendanceItem | null>(null);
  const [editAttForm, setEditAttForm] = useState({
    date: "",
    location: "",
    status: "full" as LabourAttendanceStatus,
    note: "",
  });

  // Quick advance / payment form state
  const [txForm, setTxForm] = useState({
    workerId: "",
    type: "advance" as LabourTransactionType,
    amountRupees: "",
    date: todayStr(),
    location: "",
    mode: "cash" as LabourPaymentMode,
    note: "",
  });
  const [editingTx, setEditingTx] = useState<LabourTransactionItem | null>(null);
  const [editTxForm, setEditTxForm] = useState({
    type: "advance" as LabourTransactionType,
    amountRupees: "",
    date: "",
    location: "",
    mode: "cash" as LabourPaymentMode,
    note: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/labour", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Failed to load labour data.");
      }
      const data = await res.json();
      setWorkers(data.workers ?? []);
      setAttendances(data.attendances ?? []);
      setTransactions(data.transactions ?? []);
      if (data.totals) setTotals(data.totals);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load labour data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workers.filter((w) => {
      if (statusFilter === "active" && !w.isActive) return false;
      if (statusFilter === "inactive" && w.isActive) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.phone.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q)
      );
    });
  }, [workers, search, statusFilter]);

  const activeWorkersForHaazri = useMemo(() => {
    const q = attSearch.trim().toLowerCase();
    return workers.filter((w) => {
      if (!w.isActive) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) || w.role.toLowerCase().includes(q)
      );
    });
  }, [workers, attSearch]);

  const attendanceForSelectedDate = useMemo(() => {
    const map = new Map<string, LabourAttendanceItem>();
    for (const a of attendances) {
      if (a.date === attDate) {
        map.set(a.workerId, a);
      }
    }
    return map;
  }, [attendances, attDate]);

  // --- Worker Handlers ---
  const openAddWorker = () => {
    setEditingWorkerId(null);
    setWorkerForm(emptyWorkerForm);
    setWorkerModalOpen(true);
  };

  const openEditWorker = (w: LabourWorkerItem) => {
    setEditingWorkerId(w.id);
    setWorkerForm({
      name: w.name,
      phone: w.phone,
      role: w.role,
      payType: w.payType,
      rateRupees: paiseToRupeesInput(w.ratePaise),
      isActive: w.isActive,
      idType: w.idType,
      idLast4: w.idLast4,
    });
    setWorkerModalOpen(true);
  };

  const handleSaveWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    const ratePaise = parseRupeesToPaise(workerForm.rateRupees, {
      allowZero: true,
    });
    if (workerForm.name.trim().length < 2) {
      toast.error("Naam kam se kam 2 letters ka ho.");
      return;
    }
    if (ratePaise === null) {
      toast.error("Sahi dehadi / salary (₹) daalein.");
      return;
    }
    if (
      (workerForm.idType && !/^\d{4}$/.test(workerForm.idLast4.trim())) ||
      (!workerForm.idType && workerForm.idLast4.trim())
    ) {
      toast.error("ID type chunein aur sirf aakhri 4 digit (0-9) daalein.");
      return;
    }

    setSaving(true);
    try {
      const url = editingWorkerId
        ? `/api/admin/labour/${editingWorkerId}`
        : "/api/admin/labour";
      const res = await fetch(url, {
        method: editingWorkerId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: workerForm.name.trim(),
          phone: workerForm.phone.trim(),
          role: workerForm.role.trim(),
          payType: workerForm.payType,
          ratePaise,
          isActive: workerForm.isActive,
          idType: workerForm.idType,
          idLast4: workerForm.idLast4.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Save failed.");
      toast.success(editingWorkerId ? "Labour update ho gaya." : "Labour add ho gaya.");
      setWorkerModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleWorkerActive = async (w: LabourWorkerItem) => {
    try {
      const res = await fetch(`/api/admin/labour/${w.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !w.isActive }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Status update failed.");
      }
      toast.success(`${w.name}: ${!w.isActive ? "Chalu" : "Band"} kar diya.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  const handleDeleteWorker = async (w: LabourWorkerItem) => {
    if (
      !confirm(
        `"${w.name}" aur uski saari haazri / payment entries delete karni hain?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/labour/${w.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed.");
      toast.success(`${w.name} delete ho gaya.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  // --- Attendance Handlers ---
  const handleMarkAttendance = async (
    workerId: string,
    status: LabourAttendanceStatus
  ) => {
    if (!attDate) {
      toast.error("Tareekh chunein.");
      return;
    }
    try {
      const res = await fetch("/api/admin/labour/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerId,
          date: attDate,
          location: attLocation.trim(),
          status,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Haazri save nahi hui.");
      toast.success("Haazri save ho gayi.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Haazri save nahi hui.");
    }
  };

  const openEditAttendance = (item: LabourAttendanceItem) => {
    setEditingAtt(item);
    setEditAttForm({
      date: item.date,
      location: item.location,
      status: item.status,
      note: item.note,
    });
  };

  const handleSaveEditAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAtt) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/labour/attendance/${editingAtt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editAttForm),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Update failed.");
      toast.success("Haazri update ho gayi.");
      setEditingAtt(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAttendance = async (item: LabourAttendanceItem) => {
    if (!confirm(`${item.workerName} ki ${item.date} wali haazri delete karein?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/labour/attendance/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed.");
      toast.success("Haazri delete ho gayi.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  // --- Transaction Handlers ---
  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountPaise = parseRupeesToPaise(txForm.amountRupees);
    if (!txForm.workerId) {
      toast.error("Labour chunein.");
      return;
    }
    if (amountPaise === null) {
      toast.error("Sahi amount (₹) daalein.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/labour/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerId: txForm.workerId,
          type: txForm.type,
          amountPaise,
          date: txForm.date,
          location: txForm.location.trim(),
          mode: txForm.mode,
          note: txForm.note.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Entry save nahi hui.");
      toast.success(
        txForm.type === "advance"
          ? "Advance entry save ho gayi."
          : "Payment entry save ho gayi."
      );
      setTxForm((prev) => ({
        ...prev,
        amountRupees: "",
        note: "",
      }));
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Entry save nahi hui.");
    } finally {
      setSaving(false);
    }
  };

  const openEditTx = (tx: LabourTransactionItem) => {
    setEditingTx(tx);
    setEditTxForm({
      type: tx.type,
      amountRupees: paiseToRupeesInput(tx.amountPaise),
      date: tx.date,
      location: tx.location,
      mode: tx.mode,
      note: tx.note,
    });
  };

  const handleSaveEditTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    const amountPaise = parseRupeesToPaise(editTxForm.amountRupees);
    if (amountPaise === null) {
      toast.error("Sahi amount (₹) daalein.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/labour/transactions/${editingTx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: editTxForm.type,
          amountPaise,
          date: editTxForm.date,
          location: editTxForm.location.trim(),
          mode: editTxForm.mode,
          note: editTxForm.note.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Update failed.");
      toast.success("Entry update ho gayi.");
      setEditingTx(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTx = async (tx: LabourTransactionItem) => {
    if (
      !confirm(
        `${tx.workerName} ki ${formatRupees(tx.amountPaise)} (${tx.type}) entry delete karein?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/labour/transactions/${tx.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed.");
      toast.success("Entry delete ho gayi.");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const inputCls =
    "w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none focus:border-accent-yellow";

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl uppercase tracking-wide text-white">
            Labour &amp; Hisaab
          </h2>
          <p className="mt-0.5 text-xs text-white/55">
            Dehadi / salary, haazri, advance-payment aur ID check (sirf aakhri 4 digit). Monthly salary 30 din ke hisaab se count hoti hai.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/10"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddWorker}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent-yellow px-4 py-2.5 font-display text-xs uppercase tracking-wider text-deep-purple hover:bg-accent-yellow/90"
          >
            <Plus className="h-4 w-4" />
            Add Labour
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/50">
            Chalu Labour
          </span>
          <span className="mt-1.5 block font-mono-ibm text-xl font-bold text-white">
            {totals.activeWorkers}
            <span className="ml-1 text-xs font-normal text-white/40">
              / {totals.totalWorkers}
            </span>
          </span>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
            Total Kamaaya
          </span>
          <span className="mt-1.5 block font-mono-ibm text-xl font-bold text-emerald-300">
            {formatRupees(totals.totalEarnedPaise)}
          </span>
        </div>

        <div className="rounded-2xl border border-sky-500/20 bg-sky-500/[0.05] p-4">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-sky-200/80">
            Total Diya
          </span>
          <span className="mt-1.5 block font-mono-ibm text-xl font-bold text-sky-300">
            {formatRupees(totals.totalGivenPaise)}
          </span>
        </div>

        <div className="rounded-2xl border border-accent-yellow/25 bg-accent-yellow/[0.06] p-4">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-accent-yellow/85">
            Total Baaki
          </span>
          <span className="mt-1.5 block font-mono-ibm text-xl font-bold text-accent-yellow">
            {formatRupees(totals.totalBalancePaise)}
          </span>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "list", label: "Labour List", icon: UserCheck },
            { id: "haazri", label: "Haazri", icon: CalendarCheck },
            { id: "payments", label: "Advance & Payment", icon: Wallet },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition",
                active
                  ? "bg-accent-yellow text-deep-purple"
                  : "border border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-white/50">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading labour data...
        </div>
      ) : subTab === "list" ? (
        /* --- SUB-TAB 1: LABOUR LIST --- */
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Naam, phone ya kaam khojein..."
                className={cn(inputCls, "pl-10")}
              />
            </div>
            <div className="flex gap-2">
              {(["all", "active", "inactive"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-xs font-semibold capitalize transition",
                    statusFilter === f
                      ? "bg-white text-deep-purple"
                      : "border border-white/10 bg-white/5 text-white/65 hover:text-white"
                  )}
                >
                  {f === "all" ? "Sab" : f === "active" ? "Chalu" : "Band"}
                </button>
              ))}
            </div>
          </div>

          {filteredWorkers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 py-12 text-center text-xs text-white/50">
              Abhi koi labour entry nahi hai. &ldquo;Add Labour&rdquo; button dabayein.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredWorkers.map((w) => {
                const bal = w.hisaab.balancePaise;
                return (
                  <div
                    key={w.id}
                    className={cn(
                      "rounded-2xl border p-4 sm:p-5 transition",
                      w.isActive
                        ? "border-white/10 bg-white/[0.03]"
                        : "border-white/5 bg-white/[0.01] opacity-70"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl tracking-wide text-white">
                            {w.name}
                          </h3>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                              w.isActive
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-white/10 text-white/55"
                            )}
                          >
                            {w.isActive ? "Chalu" : "Band"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-white/65">
                          {w.role || "General Labour"} ·{" "}
                          <span className="font-semibold text-accent-yellow">
                            {formatRupees(w.ratePaise)}
                          </span>{" "}
                          / {w.payType === "monthly" ? "mahina (÷30)" : "din (dehadi)"}
                        </p>
                        {w.phone && (
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
                            <Phone className="h-3.5 w-3.5" />
                            <a href={`tel:${w.phone}`} className="hover:text-accent-yellow">
                              {w.phone}
                            </a>
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditWorker(w)}
                          title="Edit"
                          className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/75 hover:border-accent-yellow hover:text-accent-yellow"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleWorkerActive(w)}
                          title={w.isActive ? "Band karein" : "Chalu karein"}
                          className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/75 hover:border-accent-yellow hover:text-accent-yellow"
                        >
                          {w.isActive ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWorker(w)}
                          title="Delete"
                          className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* ID Verification badge */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-[11px]">
                      <ShieldCheck
                        className={cn(
                          "h-4 w-4 shrink-0",
                          w.idLast4 ? "text-emerald-400" : "text-white/30"
                        )}
                      />
                      {w.idType && w.idLast4 ? (
                        <span className="text-white/80">
                          {ID_TYPE_LABELS[w.idType]} •••• <strong>{w.idLast4}</strong>
                          {w.idVerifiedBy && (
                            <span className="text-white/50">
                              {" "}
                              — {w.idVerifiedBy} ({formatDateShort(w.idVerifiedAt)})
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-white/45">ID check pending</span>
                      )}
                    </div>

                    {/* Auto Hisaab */}
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-white/[0.03] p-3 text-center">
                      <div>
                        <span className="block text-[9px] uppercase tracking-wider text-white/45">
                          Kamaaya
                        </span>
                        <span className="mt-0.5 block font-mono-ibm text-sm font-bold text-emerald-300">
                          {formatRupees(w.hisaab.earnedPaise)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9px] uppercase tracking-wider text-white/45">
                          Diya
                        </span>
                        <span className="mt-0.5 block font-mono-ibm text-sm font-bold text-sky-300">
                          {formatRupees(w.hisaab.givenPaise)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9px] uppercase tracking-wider text-white/45">
                          {bal < 0 ? "Extra Diya" : "Baaki"}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block font-mono-ibm text-sm font-bold",
                            bal > 0
                              ? "text-accent-yellow"
                              : bal < 0
                                ? "text-orange-300"
                                : "text-emerald-400"
                          )}
                        >
                          {formatRupees(Math.abs(bal))}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-white/55">
                      <span>
                        Haazri: {w.hisaab.fullDays} Full · {w.hisaab.halfDays} Half ·{" "}
                        {w.hisaab.absentDays} Absent
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSubTab("payments");
                            setTxForm((prev) => ({ ...prev, workerId: w.id }));
                          }}
                          className="font-semibold text-accent-yellow hover:underline"
                        >
                          + Advance/Pay
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : subTab === "haazri" ? (
        /* --- SUB-TAB 2: HAAZRI (ATTENDANCE) --- */
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <h3 className="font-display text-lg uppercase tracking-wide text-white">
              Haazri Lagayein
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Tareekh
                </label>
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className={cn(inputCls, "[color-scheme:dark]")}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Mela / Jagah
                </label>
                <input
                  type="text"
                  value={attLocation}
                  onChange={(e) => setAttLocation(e.target.value)}
                  placeholder="e.g. Kuchaman City Mela"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Labour Khojein
                </label>
                <input
                  type="text"
                  value={attSearch}
                  onChange={(e) => setAttSearch(e.target.value)}
                  placeholder="Naam ya kaam..."
                  className={inputCls}
                />
              </div>
            </div>

            {activeWorkersForHaazri.length === 0 ? (
              <p className="py-4 text-center text-xs text-white/45">
                Koi chalu labour nahi mila.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeWorkersForHaazri.map((w) => {
                  const marked = attendanceForSelectedDate.get(w.id);
                  return (
                    <div
                      key={w.id}
                      className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-black/20 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-semibold text-white">{w.name}</p>
                        <p className="text-[11px] text-white/55">
                          {w.role || "General Labour"}
                          {marked?.location ? ` · ${marked.location}` : ""}
                        </p>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: "full", label: "Poora Din", activeCls: "bg-emerald-500 text-black" },
                            { id: "half", label: "Aadha Din", activeCls: "bg-accent-yellow text-deep-purple" },
                            { id: "absent", label: "Gairhaazir", activeCls: "bg-red-500 text-white" },
                          ] as const
                        ).map((opt) => {
                          const isSelected = marked?.status === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleMarkAttendance(w.id, opt.id)}
                              className={cn(
                                "rounded-xl px-3 py-2 text-xs font-semibold transition",
                                isSelected
                                  ? opt.activeCls
                                  : "border border-white/15 bg-white/5 text-white/75 hover:bg-white/10"
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Attendance History */}
          <div className="space-y-3">
            <h3 className="font-display text-lg uppercase tracking-wide text-white">
              Haazri History ({attendances.length})
            </h3>
            {attendances.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/15 py-8 text-center text-xs text-white/45">
                Abhi koi haazri entry nahi hai.
              </p>
            ) : (
              <div className="space-y-2">
                {attendances.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {a.workerName}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-white/60">
                        <span>{a.date}</span>
                        {a.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-accent-yellow" />
                            {a.location}
                          </span>
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                            a.status === "full"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : a.status === "half"
                                ? "bg-accent-yellow/20 text-accent-yellow"
                                : "bg-red-500/20 text-red-300"
                          )}
                        >
                          {a.status === "full"
                            ? "Poora"
                            : a.status === "half"
                              ? "Aadha"
                              : "Gairhaazir"}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditAttendance(a)}
                        className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/75 hover:border-accent-yellow hover:text-accent-yellow"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttendance(a)}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* --- SUB-TAB 3: ADVANCE & PAYMENT --- */
        <div className="space-y-6">
          <form
            onSubmit={handleAddTransaction}
            className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
          >
            <h3 className="font-display text-lg uppercase tracking-wide text-white">
              Advance / Payment Entry
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Labour *
                </label>
                <select
                  value={txForm.workerId}
                  onChange={(e) => setTxForm({ ...txForm, workerId: e.target.value })}
                  className={cn(inputCls, "[&>option]:bg-deep-purple")}
                  required
                >
                  <option value="">Labour chunein...</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} {!w.isActive ? "(Band)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Type *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "advance", label: "Advance" },
                      { id: "payment", label: "Payment" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTxForm({ ...txForm, type: opt.id })}
                      className={cn(
                        "rounded-xl py-2.5 text-xs font-semibold transition",
                        txForm.type === opt.id
                          ? "bg-accent-yellow text-deep-purple"
                          : "border border-white/15 bg-white/5 text-white/75"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={txForm.amountRupees}
                  onChange={(e) =>
                    setTxForm({ ...txForm, amountRupees: e.target.value })
                  }
                  placeholder="e.g. 500"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Tareekh *
                </label>
                <input
                  type="date"
                  value={txForm.date}
                  onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                  className={cn(inputCls, "[color-scheme:dark]")}
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Mode
                </label>
                <select
                  value={txForm.mode}
                  onChange={(e) =>
                    setTxForm({ ...txForm, mode: e.target.value as LabourPaymentMode })
                  }
                  className={cn(inputCls, "[&>option]:bg-deep-purple")}
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank">Bank</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Mela / Jagah (optional)
                </label>
                <input
                  type="text"
                  value={txForm.location}
                  onChange={(e) => setTxForm({ ...txForm, location: e.target.value })}
                  placeholder="e.g. Pilani Trade Fair"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={txForm.note}
                  onChange={(e) => setTxForm({ ...txForm, note: e.target.value })}
                  placeholder="Short remark..."
                  className={inputCls}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent-yellow px-5 py-3 font-display text-sm uppercase tracking-wider text-deep-purple hover:bg-accent-yellow/90 disabled:opacity-60 sm:w-auto"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Save Entry
            </button>
          </form>

          {/* Transactions History */}
          <div className="space-y-3">
            <h3 className="font-display text-lg uppercase tracking-wide text-white">
              Advance / Payment History ({transactions.length})
            </h3>
            {transactions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/15 py-8 text-center text-xs text-white/45">
                Abhi koi advance ya payment entry nahi hai.
              </p>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {tx.workerName}{" "}
                        <span className="font-mono-ibm text-accent-yellow">
                          {formatRupees(tx.amountPaise)}
                        </span>
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-white/60">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                            tx.type === "advance"
                              ? "bg-orange-500/20 text-orange-300"
                              : "bg-sky-500/20 text-sky-300"
                          )}
                        >
                          {tx.type}
                        </span>
                        <span>{tx.date}</span>
                        <span className="uppercase">{tx.mode}</span>
                        {tx.location && <span>· {tx.location}</span>}
                        {tx.note && <span>· {tx.note}</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditTx(tx)}
                        className="rounded-lg border border-white/10 bg-white/5 p-2 text-white/75 hover:border-accent-yellow hover:text-accent-yellow"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(tx)}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- ADD / EDIT LABOUR MODAL --- */}
      {workerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-deep-purple p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-xl uppercase tracking-wide text-white">
                {editingWorkerId ? "Edit Labour" : "Add Labour"}
              </h3>
              <button
                type="button"
                onClick={() => setWorkerModalOpen(false)}
                className="text-white/45 hover:text-white"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSaveWorker} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    Naam *
                  </label>
                  <input
                    type="text"
                    required
                    value={workerForm.name}
                    onChange={(e) =>
                      setWorkerForm({ ...workerForm, name: e.target.value })
                    }
                    placeholder="e.g. Ramesh Kumar"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={workerForm.phone}
                    onChange={(e) =>
                      setWorkerForm({ ...workerForm, phone: e.target.value })
                    }
                    placeholder="+91..."
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    Kaam
                  </label>
                  <input
                    type="text"
                    value={workerForm.role}
                    onChange={(e) =>
                      setWorkerForm({ ...workerForm, role: e.target.value })
                    }
                    placeholder="e.g. Operator, Helper"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    Status
                  </label>
                  <select
                    value={workerForm.isActive ? "active" : "inactive"}
                    onChange={(e) =>
                      setWorkerForm({
                        ...workerForm,
                        isActive: e.target.value === "active",
                      })
                    }
                    className={cn(inputCls, "[&>option]:bg-deep-purple")}
                  >
                    <option value="active">Chalu</option>
                    <option value="inactive">Band</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    Salary Type
                  </label>
                  <select
                    value={workerForm.payType}
                    onChange={(e) =>
                      setWorkerForm({
                        ...workerForm,
                        payType: e.target.value as LabourPayType,
                      })
                    }
                    className={cn(inputCls, "[&>option]:bg-deep-purple")}
                  >
                    <option value="daily">Dehadi (per day)</option>
                    <option value="monthly">Mahina (monthly ÷ 30)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    {workerForm.payType === "monthly"
                      ? "Monthly Salary (₹) *"
                      : "Dehadi (₹ / din) *"}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={workerForm.rateRupees}
                    onChange={(e) =>
                      setWorkerForm({ ...workerForm, rateRupees: e.target.value })
                    }
                    placeholder={workerForm.payType === "monthly" ? "e.g. 15000" : "e.g. 500"}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* ID Verification — strictly last 4 digits only */}
              <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3.5">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    ID Check (Sirf Aakhri 4 Digit)
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/55">
                    Poora ID number ya ID ki photo kabhi save mat karein. Kisne aur kab check kiya, server khud save karega.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                      ID Type
                    </label>
                    <select
                      value={workerForm.idType}
                      onChange={(e) =>
                        setWorkerForm({
                          ...workerForm,
                          idType: e.target.value as LabourIdType,
                          idLast4: e.target.value ? workerForm.idLast4 : "",
                        })
                      }
                      className={cn(inputCls, "[&>option]:bg-deep-purple")}
                    >
                      <option value="">Check nahi hua</option>
                      <option value="aadhaar">Aadhaar</option>
                      <option value="pan">PAN Card</option>
                      <option value="voter">Voter ID</option>
                      <option value="driving_license">Driving License</option>
                      <option value="other">Other ID</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                      Aakhri 4 Digit
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      disabled={!workerForm.idType}
                      value={workerForm.idLast4}
                      onChange={(e) =>
                        setWorkerForm({
                          ...workerForm,
                          idLast4: e.target.value.replace(/\D/g, "").slice(0, 4),
                        })
                      }
                      placeholder="1234"
                      className={cn(
                        inputCls,
                        "font-mono-ibm tracking-widest",
                        !workerForm.idType && "opacity-40"
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setWorkerModalOpen(false)}
                  className="rounded-xl bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-accent-yellow px-5 py-2.5 font-display text-xs uppercase tracking-wider text-deep-purple hover:bg-accent-yellow/90 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingWorkerId ? "Save Changes" : "Add Labour"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT ATTENDANCE MODAL --- */}
      {editingAtt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-deep-purple p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg uppercase text-white">
                Edit Haazri — {editingAtt.workerName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingAtt(null)}
                className="text-white/45 hover:text-white"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditAttendance} className="space-y-3">
              <input
                type="date"
                value={editAttForm.date}
                onChange={(e) => setEditAttForm({ ...editAttForm, date: e.target.value })}
                className={cn(inputCls, "[color-scheme:dark]")}
              />
              <input
                type="text"
                value={editAttForm.location}
                onChange={(e) =>
                  setEditAttForm({ ...editAttForm, location: e.target.value })
                }
                placeholder="Mela / Jagah"
                className={inputCls}
              />
              <select
                value={editAttForm.status}
                onChange={(e) =>
                  setEditAttForm({
                    ...editAttForm,
                    status: e.target.value as LabourAttendanceStatus,
                  })
                }
                className={cn(inputCls, "[&>option]:bg-deep-purple")}
              >
                <option value="full">Poora Din</option>
                <option value="half">Aadha Din</option>
                <option value="absent">Gairhaazir</option>
              </select>
              <input
                type="text"
                value={editAttForm.note}
                onChange={(e) => setEditAttForm({ ...editAttForm, note: e.target.value })}
                placeholder="Note (optional)"
                className={inputCls}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAtt(null)}
                  className="rounded-xl bg-white/5 px-4 py-2 text-xs font-semibold text-white/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-accent-yellow px-4 py-2 font-display text-xs uppercase text-deep-purple"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT TRANSACTION MODAL --- */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-deep-purple p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg uppercase text-white">
                Edit Entry — {editingTx.workerName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="text-white/45 hover:text-white"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditTx} className="space-y-3">
              <select
                value={editTxForm.type}
                onChange={(e) =>
                  setEditTxForm({
                    ...editTxForm,
                    type: e.target.value as LabourTransactionType,
                  })
                }
                className={cn(inputCls, "[&>option]:bg-deep-purple")}
              >
                <option value="advance">Advance</option>
                <option value="payment">Payment</option>
              </select>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={editTxForm.amountRupees}
                onChange={(e) =>
                  setEditTxForm({ ...editTxForm, amountRupees: e.target.value })
                }
                placeholder="Amount (₹)"
                className={inputCls}
              />
              <input
                type="date"
                value={editTxForm.date}
                onChange={(e) => setEditTxForm({ ...editTxForm, date: e.target.value })}
                className={cn(inputCls, "[color-scheme:dark]")}
              />
              <select
                value={editTxForm.mode}
                onChange={(e) =>
                  setEditTxForm({
                    ...editTxForm,
                    mode: e.target.value as LabourPaymentMode,
                  })
                }
                className={cn(inputCls, "[&>option]:bg-deep-purple")}
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank">Bank</option>
              </select>
              <input
                type="text"
                value={editTxForm.location}
                onChange={(e) =>
                  setEditTxForm({ ...editTxForm, location: e.target.value })
                }
                placeholder="Mela / Jagah (optional)"
                className={inputCls}
              />
              <input
                type="text"
                value={editTxForm.note}
                onChange={(e) => setEditTxForm({ ...editTxForm, note: e.target.value })}
                placeholder="Note (optional)"
                className={inputCls}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="rounded-xl bg-white/5 px-4 py-2 text-xs font-semibold text-white/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-accent-yellow px-4 py-2 font-display text-xs uppercase text-deep-purple"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
