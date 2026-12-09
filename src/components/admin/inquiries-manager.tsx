"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  Calendar,
  Eye,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/inquiry-status";

export type AdminInquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  eventCity: string;
  eventDate: string;
  packageId: string;
  packageName: string;
  notes: string;
  adminNotes?: string;
  source?: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt?: string;
};

type InquiriesManagerProps = {
  inquiries: AdminInquiry[];
  loading: boolean;
  emailConfigured: boolean | null;
  onRefresh: () => void;
  onUpdated: (updated: AdminInquiry) => void;
  onDeleted: (id: string) => void;
};

const statusBadgeStyles: Record<InquiryStatus, string> = {
  New: "border-orange-500/30 bg-orange-500/15 text-orange-300",
  Pending: "border-amber-400/35 bg-amber-400/15 text-amber-300",
  Contacted: "border-sky-400/35 bg-sky-400/15 text-sky-300",
  Completed: "border-emerald-400/35 bg-emerald-400/15 text-emerald-300",
};

function formatDisplayDate(value: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toIsoDateKey(value?: string) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function InquiriesManager({
  inquiries,
  loading,
  emailConfigured,
  onRefresh,
  onUpdated,
  onDeleted,
}: InquiriesManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | InquiryStatus>("All");
  const [dateFilter, setDateFilter] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Detail modal state
  const [selectedInquiry, setSelectedInquiry] = useState<AdminInquiry | null>(
    null
  );
  const [adminNotesDraft, setAdminNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<AdminInquiry | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (selectedInquiry) {
      setAdminNotesDraft(selectedInquiry.adminNotes ?? "");
    }
  }, [selectedInquiry]);

  useEffect(() => {
    if (!selectedInquiry && !deleteTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (deleteTarget && !deleting) setDeleteTarget(null);
        else if (selectedInquiry) setSelectedInquiry(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedInquiry, deleteTarget, deleting]);

  const handleStatusChange = async (id: string, newStatus: InquiryStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update status");
      }
      onUpdated(data);
      if (selectedInquiry?.id === id) {
        setSelectedInquiry(data);
      }
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedInquiry) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/inquiries/${selectedInquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNotes: adminNotesDraft }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save internal notes");
      }
      onUpdated(data);
      setSelectedInquiry(data);
      toast.success("Internal follow-up notes saved");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save follow-up notes"
      );
    } finally {
      setSavingNotes(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/inquiries/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete enquiry");
      }
      onDeleted(deleteTarget.id);
      if (selectedInquiry?.id === deleteTarget.id) {
        setSelectedInquiry(null);
      }
      toast.success(`Deleted enquiry from ${deleteTarget.name}`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete enquiry"
      );
    } finally {
      setDeleting(false);
    }
  };

  const filteredInquiries = inquiries.filter((inq) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      inq.name.toLowerCase().includes(q) ||
      inq.phone.toLowerCase().includes(q) ||
      inq.email.toLowerCase().includes(q) ||
      inq.eventCity.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === "All" || inq.status === statusFilter;

    const matchesDate =
      !dateFilter ||
      toIsoDateKey(inq.eventDate) === dateFilter ||
      toIsoDateKey(inq.createdAt) === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const statusCounts = {
    All: inquiries.length,
    New: inquiries.filter((i) => i.status === "New").length,
    Pending: inquiries.filter((i) => i.status === "Pending").length,
    Contacted: inquiries.filter((i) => i.status === "Contacted").length,
    Completed: inquiries.filter((i) => i.status === "Completed").length,
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl tracking-wide uppercase text-white">
            Business Enquiries
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            Manage event, mela, partnership, and general enquiries from both the homepage and contact page.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/85 transition hover:border-accent-yellow/50 hover:text-accent-yellow disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Email Notification Configuration Warning */}
      {emailConfigured === false && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-xs text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold text-amber-100">
              Email notifications are not configured
            </p>
            <p className="mt-0.5 text-amber-200/80">
              Set <code className="rounded bg-black/30 px-1 py-0.5">EMAIL_USER</code> and{" "}
              <code className="rounded bg-black/30 px-1 py-0.5">EMAIL_APP_PASSWORD</code> in your environment variables to receive automatic email alerts for new enquiries.
            </p>
          </div>
        </div>
      )}

      {/* Search & Filters Bar */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search by name or phone */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, phone number, email, or city..."
              aria-label="Search enquiries"
              className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pr-4 pl-10 text-xs text-white placeholder-white/40 outline-none transition focus:border-accent-yellow"
            />
          </div>

          {/* Date filter */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter enquiries by date"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white/85 outline-none [color-scheme:dark] focus:border-accent-yellow"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white/70 transition hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(["All", ...INQUIRY_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-accent-yellow font-semibold text-[#0B061C]"
                    : "border border-white/15 bg-white/[0.03] text-white/70 hover:border-accent-yellow/50 hover:text-white"
                }`}
              >
                <span>{status}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-[#0B061C]/15 text-[#0B061C]" : "bg-white/10"
                  }`}
                >
                  {statusCounts[status]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Enquiries List */}
      {loading && inquiries.length === 0 ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent-yellow border-t-transparent" />
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center text-sm text-white/50">
          <MessageSquare className="mx-auto mb-3 h-10 w-10 opacity-30" />
          {inquiries.length === 0
            ? "No enquiries received yet."
            : "No enquiries match your current search or filter."}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredInquiries.map((inq) => {
            const waDigits = inq.phone.replace(/\D/g, "");
            return (
              <div
                key={inq.id}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 transition hover:border-accent-yellow/35 hover:bg-white/[0.035]"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  {/* Left: Complete Enquiry Summary */}
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h4 className="font-display text-xl tracking-wide text-white">
                        {inq.name}
                      </h4>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          statusBadgeStyles[inq.status] ?? statusBadgeStyles.New
                        }`}
                      >
                        {inq.status}
                      </span>
                      <span className="rounded-full border border-accent-yellow/25 bg-accent-yellow/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-yellow">
                        {inq.packageName}
                      </span>
                      {inq.adminNotes && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-white/70">
                          <Lock className="h-2.5 w-2.5" /> Admin Note
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-white/75">
                      <a
                        href={`tel:${inq.phone}`}
                        className="inline-flex items-center gap-1.5 transition hover:text-accent-yellow"
                      >
                        <PhoneCall className="h-3.5 w-3.5 text-accent-yellow" />
                        <span>{inq.phone}</span>
                      </a>
                      <a
                        href={`mailto:${inq.email}`}
                        className="inline-flex items-center gap-1.5 transition hover:text-accent-yellow"
                      >
                        <Mail className="h-3.5 w-3.5 text-accent-yellow" />
                        <span>{inq.email}</span>
                      </a>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-accent-yellow" />
                        <span>{inq.eventCity}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-accent-yellow" />
                        <span>Event: {formatDisplayDate(inq.eventDate)}</span>
                      </span>
                      <span className="text-white/45">
                        Submitted:{" "}
                        {new Date(inq.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    {inq.notes && (
                      <p className="line-clamp-2 border-l-2 border-accent-yellow/40 pl-3 text-xs leading-relaxed text-white/65">
                        {inq.notes}
                      </p>
                    )}
                  </div>

                  {/* Right: Actions & Direct Status Dropdown */}
                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
                    <select
                      aria-label={`Status for ${inq.name}`}
                      value={inq.status}
                      disabled={updatingId === inq.id}
                      onChange={(e) =>
                        handleStatusChange(
                          inq.id,
                          e.target.value as InquiryStatus
                        )
                      }
                      className="rounded-xl border border-white/15 bg-[#12072E] px-3 py-2 text-xs font-medium text-white outline-none transition focus:border-accent-yellow disabled:opacity-50"
                    >
                      {INQUIRY_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-[#12072E]">
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setSelectedInquiry(inq)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-accent-yellow/35 bg-accent-yellow/10 px-3 py-2 text-xs font-semibold text-accent-yellow transition hover:bg-accent-yellow hover:text-[#0B061C]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View Details</span>
                    </button>

                    <a
                      href={`tel:${inq.phone}`}
                      title="Call Customer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white/85 transition hover:border-accent-yellow/50 hover:text-accent-yellow"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Call</span>
                    </a>

                    <a
                      href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                        `Hello ${inq.name}, we are reaching out from Naaz Amusement regarding your ${inq.packageName} enquiry for ${inq.eventCity}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Chat on WhatsApp"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>

                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent(
                        `Re: Your ${inq.packageName} Enquiry — Naaz Amusement`
                      )}`}
                      title="Send Email"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white/85 transition hover:border-accent-yellow/50 hover:text-accent-yellow"
                    >
                      <Mail className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(inq)}
                      title="Delete Enquiry"
                      aria-label={`Delete enquiry from ${inq.name}`}
                      className="inline-flex items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 p-2 text-red-300 transition hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── ENQUIRY DETAIL MODAL ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {selectedInquiry && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Enquiry details for ${selectedInquiry.name}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedInquiry(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#100729] shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-[#170A3B] px-6 py-5">
                <div>
                  <span className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-yellow">
                    Enquiry ID: {selectedInquiry.id}
                  </span>
                  <h3 className="mt-1 font-display text-3xl tracking-wide text-white">
                    {selectedInquiry.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  aria-label="Close enquiry details"
                  className="rounded-full border border-white/15 bg-black/30 p-2 text-white/70 transition hover:border-accent-yellow hover:text-accent-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-6 p-6">
                {/* Customer & Event Info Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-white/45">
                      Customer Details
                    </span>
                    <div className="mt-2.5 space-y-2 text-xs text-white/85">
                      <p>
                        <strong className="text-white">Name:</strong>{" "}
                        {selectedInquiry.name}
                      </p>
                      <p>
                        <strong className="text-white">Phone:</strong>{" "}
                        <a
                          href={`tel:${selectedInquiry.phone}`}
                          className="text-accent-yellow hover:underline"
                        >
                          {selectedInquiry.phone}
                        </a>
                      </p>
                      <p>
                        <strong className="text-white">Email:</strong>{" "}
                        <a
                          href={`mailto:${selectedInquiry.email}`}
                          className="text-accent-yellow hover:underline"
                        >
                          {selectedInquiry.email}
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-white/45">
                      Event &amp; Ride Details
                    </span>
                    <div className="mt-2.5 space-y-2 text-xs text-white/85">
                      <p>
                        <strong className="text-white">Category / Rides:</strong>{" "}
                        {selectedInquiry.packageName}
                      </p>
                      <p>
                        <strong className="text-white">Location:</strong>{" "}
                        {selectedInquiry.eventCity}
                      </p>
                      <p>
                        <strong className="text-white">Event Date:</strong>{" "}
                        {formatDisplayDate(selectedInquiry.eventDate)}
                      </p>
                      <p>
                        <strong className="text-white">Submitted:</strong>{" "}
                        {new Date(selectedInquiry.createdAt).toLocaleString(
                          "en-IN"
                        )}
                      </p>
                      {selectedInquiry.source && (
                        <p>
                          <strong className="text-white">Source:</strong>{" "}
                          <span className="capitalize">
                            {selectedInquiry.source}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Full Customer Message */}
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-white/45">
                    Full Customer Message
                  </span>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/85">
                    {selectedInquiry.notes || "No additional message provided."}
                  </p>
                </div>

                {/* Status Selector */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-widest text-white/45">
                      Enquiry Status
                    </span>
                    <span className="mt-1 block text-xs text-white/70">
                      Changes are saved immediately to MongoDB.
                    </span>
                  </div>
                  <select
                    aria-label="Modal status selector"
                    value={selectedInquiry.status}
                    disabled={updatingId === selectedInquiry.id}
                    onChange={(e) =>
                      handleStatusChange(
                        selectedInquiry.id,
                        e.target.value as InquiryStatus
                      )
                    }
                    className="rounded-xl border border-accent-yellow/40 bg-[#12072E] px-4 py-2 text-xs font-semibold text-accent-yellow outline-none focus:border-accent-yellow"
                  >
                    {INQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-[#12072E]">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Internal Admin Follow-Up Notes */}
                <div className="rounded-xl border border-accent-yellow/25 bg-accent-yellow/[0.04] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-accent-yellow">
                      <Lock className="h-3 w-3" /> Internal Admin Follow-Up Notes
                    </span>
                    <span className="text-[10px] text-white/45">
                      Private — Admin only
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={adminNotesDraft}
                    onChange={(e) => setAdminNotesDraft(e.target.value)}
                    placeholder="Record call outcomes, quoted details, or follow-up reminders..."
                    className="mt-2.5 w-full resize-none rounded-xl border border-white/15 bg-[#080414]/80 p-3 text-xs text-white placeholder-white/35 outline-none focus:border-accent-yellow"
                  />
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveNotes}
                      disabled={savingNotes}
                      className="inline-flex items-center gap-2 rounded-full bg-accent-yellow px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0B061C] transition hover:bg-[#F5BA47] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>
                        {savingNotes ? "Saving..." : "Save Follow-Up Notes"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Footer Quick Contact + Delete */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`tel:${selectedInquiry.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white transition hover:border-accent-yellow hover:text-accent-yellow"
                    >
                      <PhoneCall className="h-3.5 w-3.5" /> Call Customer
                    </a>
                    <a
                      href={`https://wa.me/${selectedInquiry.phone.replace(
                        /\D/g,
                        ""
                      )}?text=${encodeURIComponent(
                        `Hello ${selectedInquiry.name}, we are following up from Naaz Amusement regarding your enquiry.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                    <a
                      href={`mailto:${selectedInquiry.email}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white transition hover:border-accent-yellow hover:text-accent-yellow"
                    >
                      <Mail className="h-3.5 w-3.5" /> Email
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedInquiry)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete Enquiry
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── DELETE CONFIRMATION DIALOG ───────────────────────────────────────── */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete enquiry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deleting && setDeleteTarget(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-red-500/30 bg-[#100729] p-6 shadow-2xl"
            >
              <h4 className="font-display text-2xl tracking-wide text-white">
                Delete Enquiry?
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-white/75">
                Are you sure you want to permanently remove the enquiry from{" "}
                <strong className="text-white">{deleteTarget.name}</strong> (
                {deleteTarget.eventCity})? This action cannot be undone.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="rounded-xl bg-red-500 px-5 py-2 text-xs font-semibold text-white transition hover:bg-red-600 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
