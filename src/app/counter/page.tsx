"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Loader2,
  LogOut,
  MessageCircle,
  Minus,
  Play,
  QrCode,
  RefreshCw,
  Smartphone,
  Square,
} from "lucide-react";

type RideTile = {
  slug: string;
  name: string;
  nameHi: string;
  pricePaise: number;
};

type StaffInfo = {
  id: string;
  name: string;
};

type OpenShift = {
  id: string;
  status: string;
  startedAt: string;
};

type CompletedSale = {
  passToken: string;
  passUrl: string;
  qrCode: string;
  totalPaise: number;
  items: { rideSlug: string; rideName: string; quantity: number }[];
  paymentMode: "cash" | "upi";
  customerPhone: string;
};

type ClosedShiftSummary = {
  expectedCashPaise: number;
  collectedCashPaise: number;
  netExpectedCashPaise: number;
  countedCashPaise: number;
  cashDifferencePaise: number;
  hasMismatch: boolean;
};

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
};

function getWindowRazorpay(): RazorpayConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (getWindowRazorpay()) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CounterPage() {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffInfo | null>(null);
  const [openShift, setOpenShift] = useState<OpenShift | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [rides, setRides] = useState<RideTile[]>([]);
  const [loading, setLoading] = useState(true);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerPhone, setCustomerPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [showCashConfirm, setShowCashConfirm] = useState(false);
  const [completedSale, setCompletedSale] = useState<CompletedSale | null>(null);

  const [showCloseShift, setShowCloseShift] = useState(false);
  const [countedRupees, setCountedRupees] = useState("");
  const [closedSummary, setClosedSummary] = useState<ClosedShiftSummary | null>(
    null
  );

  const [confirmLogout, setConfirmLogout] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const sessRes = await fetch("/api/counter/session", { cache: "no-store" });
      if (!sessRes.ok) {
        router.replace("/counter/login");
        return;
      }
      const sessData = await sessRes.json();
      setStaff(sessData.staff);
      setOpenShift(sessData.openShift || null);
      setTestMode(Boolean(sessData.testMode));

      const ridesRes = await fetch("/api/counter/rides", { cache: "no-store" });
      if (ridesRes.ok) {
        const ridesData = await ridesRes.json();
        setRides(ridesData.rides || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const totalPaise = useMemo(() => {
    return rides.reduce((sum, r) => {
      const qty = cart[r.slug] || 0;
      return sum + qty * r.pricePaise;
    }, 0);
  }, [cart, rides]);

  const totalRupees = Math.round(totalPaise / 100);

  const selectedItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([rideSlug, quantity]) => ({ rideSlug, quantity }));
  }, [cart]);

  const addTicket = (slug: string) => {
    setErrorMsg(null);
    setCart((prev) => {
      const current = prev[slug] || 0;
      if (current >= 20) {
        setErrorMsg("Ek ride par 20 se zyada ticket nahi le sakte.");
        return prev;
      }
      return { ...prev, [slug]: current + 1 };
    });
  };

  const removeTicket = (slug: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setErrorMsg(null);
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[slug] || 0) - 1);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[slug];
        return copy;
      }
      return { ...prev, [slug]: nextQty };
    });
  };

  const resetSale = () => {
    setCart({});
    setCustomerPhone("");
    setShowCashConfirm(false);
    setCompletedSale(null);
    setErrorMsg(null);
  };

  const handleStartShift = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/counter/shift/start", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.message || "Shift shuru nahi ho payi.");
        return;
      }
      setOpenShift(data.shift);
      setClosedSummary(null);
    } finally {
      setBusy(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (countedRupees.trim() === "" || Number(countedRupees) < 0) {
      setErrorMsg("Gina hua cash dalein.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/counter/shift/close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countedCashRupees: Number(countedRupees) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.message || "Shift band nahi ho payi.");
        return;
      }
      setOpenShift(null);
      setShowCloseShift(false);
      setCountedRupees("");
      setCart({});
      setClosedSummary(data.shift);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCash = async () => {
    if (selectedItems.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/counter/sale/cash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: selectedItems,
          shiftId: openShift?.id,
          customerPhone,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.message || "Cash sale fail hua.");
        setShowCashConfirm(false);
        return;
      }
      setShowCashConfirm(false);
      setCompletedSale({
        passToken: data.passToken,
        passUrl: data.passUrl,
        qrCode: data.qrCode,
        totalPaise: data.totalPaise,
        items: data.items,
        paymentMode: "cash",
        customerPhone,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpiSale = async () => {
    if (selectedItems.length === 0 || totalPaise <= 0) {
      setErrorMsg("Kam se kam 1 ticket chuno");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const loaded = await loadRazorpayScript();
      const RazorpayCtor = getWindowRazorpay();
      if (!loaded || !RazorpayCtor) {
        setErrorMsg("Razorpay load nahi hua. Internet check karein.");
        setBusy(false);
        return;
      }

      const orderRes = await fetch("/api/counter/sale/upi/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: selectedItems,
          shiftId: openShift?.id,
          customerPhone,
        }),
      });
      const orderData = await orderRes.json().catch(() => null);
      if (!orderRes.ok || !orderData?.orderId) {
        setErrorMsg(orderData?.message || "UPI order nahi bana.");
        setBusy(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Naaz Amusement Counter",
        description: "Mela Ride Pass",
        order_id: orderData.orderId,
        config: {
          display: {
            blocks: {
              upi: { name: "Pay by UPI / QR", instruments: [{ method: "upi" }] },
            },
            sequence: ["block.upi"],
            preferences: { show_default_blocks: true },
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/counter/sale/upi/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json().catch(() => null);
            if (!verifyRes.ok || !verifyData?.ok) {
              setErrorMsg(
                verifyData?.message || "UPI payment verify nahi ho paya."
              );
              setBusy(false);
              return;
            }
            setCompletedSale({
              passToken: verifyData.passToken,
              passUrl: verifyData.passUrl,
              qrCode: verifyData.qrCode,
              totalPaise: verifyData.totalPaise,
              items: verifyData.items,
              paymentMode: "upi",
              customerPhone,
            });
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
          },
        },
      });

      rzp.open();
    } catch {
      setErrorMsg("UPI payment shuru nahi ho paya.");
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/counter/logout", { method: "POST" });
    router.replace("/counter/login");
  };

  if (loading || !staff) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B061C] text-white">
        <Loader2 className="h-12 w-12 animate-spin text-accent-yellow" />
      </div>
    );
  }

  // Full-screen QR after successful CASH or UPI sale
  if (completedSale) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const fullPassUrl = `${origin}${completedSale.passUrl}`;
    const cleanPhone = completedSale.customerPhone.replace(/\D/g, "");
    const targetPhone =
      cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const msg = encodeURIComponent(
      `Naaz Amusement Ride Pass (Rs ${Math.round(
        completedSale.totalPaise / 100
      )}): ${fullPassUrl}`
    );
    const whatsappHref = targetPhone
      ? `https://wa.me/${targetPhone}?text=${msg}`
      : `https://wa.me/?text=${msg}`;

    return (
      <div className="flex min-h-dvh flex-col justify-between bg-[#0B061C] px-5 py-6 text-white">
        <div className="mx-auto w-full max-w-md space-y-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-4 py-1.5 text-sm font-bold text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            PASS READY · {completedSale.paymentMode.toUpperCase()} · Rs{" "}
            {Math.round(completedSale.totalPaise / 100)}
          </div>

          <div className="rounded-3xl border-4 border-accent-yellow bg-white p-5 shadow-2xl">
            <img
              src={completedSale.qrCode}
              alt="Ride Pass QR Code"
              className="mx-auto h-64 w-64 object-contain"
            />
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {completedSale.items.map((it) => (
              <span
                key={it.rideSlug}
                className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-sm font-semibold"
              >
                {it.rideName} × {it.quantity}
              </span>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-6 w-full max-w-md space-y-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-[#25D366] font-display text-2xl tracking-wide text-black shadow-lg"
          >
            <MessageCircle className="h-7 w-7" />
            WHATSAPP PAR BHEJO
          </a>

          <button
            type="button"
            onClick={resetSale}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-accent-yellow font-display text-2xl tracking-wide text-[#0B061C]"
          >
            <RefreshCw className="h-6 w-6" />
            NAYA SALE
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#0B061C] text-white">
      {/* Test Mode Banner */}
      {testMode && (
        <div className="bg-amber-500 px-4 py-1.5 text-center text-xs font-extrabold uppercase tracking-widest text-black">
          TEST MODE (Razorpay Test Keys)
        </div>
      )}

      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 border-b border-white/15 bg-[#12092E] px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-accent-yellow">
            COUNTER · {staff.name}
          </p>
          <p className="text-xs text-white/65">
            {openShift ? "Shift Chalu Hai" : "Shift Band Hai"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {openShift ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setShowCloseShift(true);
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 font-display text-sm tracking-wider text-red-200"
            >
              <Square className="h-4 w-4" />
              SHIFT BAND
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 text-xs font-semibold text-white/80"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="mx-4 mt-3 rounded-2xl border border-red-400/40 bg-red-500/20 px-4 py-3 text-center text-sm font-semibold text-red-200">
          {errorMsg}
        </div>
      )}

      {/* Closed Shift Summary after closing */}
      {!openShift && closedSummary && (
        <div className="mx-4 mt-5 space-y-3 rounded-3xl border border-accent-yellow/40 bg-white/[0.05] p-6 text-center">
          <h2 className="font-display text-3xl text-accent-yellow">
            SHIFT BAND HO GAYI
          </h2>
          <p className="text-xl font-bold text-white">
            Cash aana chahiye: Rs{" "}
            {Math.round(closedSummary.netExpectedCashPaise / 100)}
          </p>
          <p className="text-base text-white/80">
            Aapne gina: Rs {Math.round(closedSummary.countedCashPaise / 100)}
          </p>
          {closedSummary.collectedCashPaise > 0 && (
            <p className="text-xs text-white/60">
              (Total cash sale Rs{" "}
              {Math.round(closedSummary.expectedCashPaise / 100)} − Owner ne
              liye Rs {Math.round(closedSummary.collectedCashPaise / 100)})
            </p>
          )}
          <div
            className={`rounded-2xl px-4 py-2.5 text-base font-bold ${
              closedSummary.hasMismatch
                ? "bg-red-500/25 text-red-200"
                : "bg-emerald-500/25 text-emerald-200"
            }`}
          >
            {closedSummary.hasMismatch
              ? `Fark: Rs ${Math.round(
                  closedSummary.cashDifferencePaise / 100
                )}`
              : "Hisaab bilkul sahi hai!"}
          </div>
        </div>
      )}

      {/* Main Content */}
      {!openShift ? (
        <main className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <QrCode className="mb-4 h-16 w-16 text-accent-yellow/80" />
          <h1 className="font-display text-3xl text-white">
            KAAM SHURU KAREIN
          </h1>
          <p className="mt-2 max-w-xs text-sm text-white/70">
            Ticket bechne ke liye pehle Shift shuru dabaiye
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={handleStartShift}
            className="mt-6 flex h-16 w-full max-w-xs items-center justify-center gap-3 rounded-2xl bg-accent-yellow font-display text-2xl tracking-wider text-[#0B061C] shadow-xl"
          >
            <Play className="h-6 w-6" />
            SHIFT SHURU
          </button>
        </main>
      ) : (
        <>
          {/* Ride Tiles Grid */}
          <main className="flex-1 px-4 py-4 pb-52">
            <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
              {rides.map((ride) => {
                const qty = cart[ride.slug] || 0;
                const priceRs = Math.round(ride.pricePaise / 100);
                return (
                  <div
                    key={ride.slug}
                    role="button"
                    tabIndex={0}
                    onClick={() => addTicket(ride.slug)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        addTicket(ride.slug);
                      }
                    }}
                    className={`relative flex min-h-[126px] cursor-pointer flex-col justify-between rounded-2xl border-2 p-4 transition active:scale-[0.98] ${
                      qty > 0
                        ? "border-accent-yellow bg-accent-yellow/15"
                        : "border-white/15 bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <p className="font-display text-2xl leading-tight text-white">
                        {ride.name}
                      </p>
                      <p className="mt-1 text-lg font-bold text-accent-yellow">
                        Rs {priceRs}
                      </p>
                    </div>

                    {qty > 0 ? (
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => removeTicket(ride.slug, e)}
                          aria-label={`Remove ${ride.name}`}
                          className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600 text-white shadow"
                        >
                          <Minus className="h-6 w-6" />
                        </button>
                        <span className="font-mono-ibm text-3xl font-extrabold text-white">
                          {qty}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-white/45">
                        + Tap karein
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </main>

          {/* Bottom Total + Payment Actions */}
          <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#12092E]/95 px-4 py-3 backdrop-blur-xl">
            <div className="mx-auto max-w-2xl space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-3xl tracking-wide text-accent-yellow">
                  Kul: Rs {totalRupees}
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="Phone (WhatsApp, optional)"
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, ""))
                  }
                  className="h-11 w-48 rounded-xl border border-white/20 bg-black/30 px-3 text-sm text-white placeholder:text-white/40 focus:border-accent-yellow focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-[1.6fr_1fr] gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUpiSale}
                  className={`flex h-16 items-center justify-center gap-2 rounded-2xl bg-accent-yellow font-display text-3xl tracking-wider text-[#0B061C] shadow-lg ${
                    busy || totalPaise <= 0 ? "opacity-50" : ""
                  }`}
                >
                  <Smartphone className="h-7 w-7" />
                  UPI
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (selectedItems.length === 0 || totalPaise <= 0) {
                      setErrorMsg("Kam se kam 1 ticket chuno");
                      return;
                    }
                    setErrorMsg(null);
                    setShowCashConfirm(true);
                  }}
                  className={`flex h-16 items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400/60 bg-emerald-600 font-display text-2xl tracking-wider text-white ${
                    busy || totalPaise <= 0 ? "opacity-50" : ""
                  }`}
                >
                  <Banknote className="h-6 w-6" />
                  CASH
                </button>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* Cash Confirmation Modal */}
      {showCashConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-sm">
          <div className="w-full max-w-sm space-y-5 rounded-3xl border border-white/20 bg-[#150B33] p-6 text-center shadow-2xl">
            <Banknote className="mx-auto h-14 w-14 text-emerald-400" />
            <h2 className="font-display text-4xl text-white">
              Rs {totalRupees} LIYE?
            </h2>
            <p className="text-sm text-white/75">
              Cash haath mein aane ke baad hi Haan dabaiye
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowCashConfirm(false)}
                className="h-14 rounded-2xl border border-white/20 bg-white/10 font-display text-xl text-white"
              >
                NAHI
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmCash}
                className="h-14 rounded-2xl bg-emerald-600 font-display text-xl text-white"
              >
                {busy ? "..." : `Rs ${totalRupees} LIYE`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shift Close Modal (blind count first) */}
      {showCloseShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-sm">
          <form
            onSubmit={handleCloseShift}
            className="w-full max-w-sm space-y-4 rounded-3xl border border-white/20 bg-[#150B33] p-6 text-center shadow-2xl"
          >
            <AlertTriangle className="mx-auto h-12 w-12 text-accent-yellow" />
            <h2 className="font-display text-3xl text-white">SHIFT BAND KAREIN</h2>
            <p className="text-sm text-white/75">
              Galle mein jitna cash hai gin kar dalein (Rs mein)
            </p>
            <input
              type="number"
              min="0"
              step="1"
              required
              autoFocus
              value={countedRupees}
              onChange={(e) => setCountedRupees(e.target.value)}
              placeholder="Gina hua cash (Rs)"
              className="h-14 w-full rounded-2xl border border-white/20 bg-black/40 px-4 text-center text-2xl font-bold text-white focus:border-accent-yellow focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowCloseShift(false)}
                className="h-14 rounded-2xl border border-white/20 bg-white/10 font-display text-xl text-white"
              >
                NAHI
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-14 rounded-2xl bg-red-600 font-display text-xl text-white"
              >
                {busy ? "..." : "BAND KAREIN"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logout Confirm Modal */}
      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-sm">
          <div className="w-full max-w-sm space-y-5 rounded-3xl border border-white/20 bg-[#150B33] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl text-white">LOGOUT KAREIN?</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="h-14 rounded-2xl border border-white/20 bg-white/10 font-display text-xl text-white"
              >
                NAHI
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="h-14 rounded-2xl bg-red-600 font-display text-xl text-white"
              >
                HAAN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
