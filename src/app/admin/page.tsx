"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { motion, AnimatePresence } from "motion/react";
import { useAuthStore } from "@/stores/auth-store";
import { useRidesStore } from "@/stores/rides-store";
import { useLocationsStore, LocationEvent, RidePricing } from "@/stores/locations-store";
import { Ride, Thrill } from "@/lib/rides";

import { toast } from "sonner";
import { CloudinaryUploadButton } from "@/components/admin/cloudinary-upload-button";
import {
  InquiriesManager,
  type AdminInquiry,
} from "@/components/admin/inquiries-manager";
import { OperatorsManager } from "@/components/admin/operators-manager";
import { ScanHisaab } from "@/components/admin/scan-hisaab";
import { CounterStaffManager } from "@/components/admin/counter-staff-manager";
import { ShiftHisaab } from "@/components/admin/shift-hisaab";
import { SalesAndFreePass } from "@/components/admin/sales-free-pass";
import { LabourManager } from "@/components/admin/labour-manager";
import {
  LayoutDashboard,
  Calendar,
  Trash2,
  Edit3,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sliders,
  Users,
  DollarSign,
  TrendingUp,
  Briefcase,
  Layers,
  ArrowUpRight,
  MessageSquare,
  PhoneCall,
  MapPin,
  Clock,
  Bell,
  LogOut,
  Inbox,
  QrCode,
  BarChart3,
  Ticket,
  Wallet,
  Gift,
  ChevronDown,
} from "lucide-react";

const slugifyRideName = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const paiseToRupeesStr = (paise: number) =>
  Number.isFinite(paise) ? String(paise / 100) : "";

const rupeesStrToPaise = (val: string) => {
  const trimmed = val.trim();
  if (!trimmed) return NaN;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) : NaN;
};

const emptyRideForm = {
  name: "",
  slug: "",
  nameHi: "",
  thrill: "Medium" as Thrill,
  minAge: "",
  capacity: "",
  priceRupees: "",
  duration: "5 min",
  tagline: "",
  description: "",
  image: "/p1.jpg",
  tint: "#210C6D",
};
import { ContentManager } from "@/components/admin/content-manager";

export default function AdminPage() {
  const router = useRouter();
  const {
    bookings,
    updateBookingStatus,
    deleteBooking,
    addBooking,
    user,
    isAdmin,
    sessionChecked,
    checkSession,
    logout,
    fetchBookings,
  } = useAuthStore();
  const { rides, addRide, updateRide, deleteRide, resetRides, fetchRides } = useRidesStore();
  const { locations, addLocation, updateLocation, deleteLocation, fetchLocations } = useLocationsStore();
  
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "bookings" | "rides" | "users" | "content" | "locations" | "inquiries" | "operators" | "counter-staff" | "shifts" | "free-pass" | "hisaab" | "labour">("dashboard");
  const [searchQuery, setSearchQuery] = useState("");

  // Inquiries state
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const knownInquiryIdsRef = useRef<Set<string> | null>(null);

  const fetchInquiries = useCallback(async (isBackground = false) => {
    if (!isBackground) setInquiriesLoading(true);
    try {
      const res = await fetch("/api/inquiries", { cache: "no-store" });
      if (res.status === 401) {
        return;
      }
      const headerVal = res.headers.get("X-Email-Configured");
      if (headerVal === "true" || headerVal === "false") {
        setEmailConfigured(headerVal === "true");
      }
      if (res.ok) {
        const list = (await res.json()) as AdminInquiry[];
        if (knownInquiryIdsRef.current !== null) {
          const newOnes = list.filter(
            (item) => !knownInquiryIdsRef.current!.has(item.id)
          );
          if (newOnes.length > 0) {
            const latest = newOnes[0];
            toast.info(
              newOnes.length === 1
                ? `New enquiry from ${latest.name} (${latest.eventCity})`
                : `${newOnes.length} new business enquiries received!`
            );
          }
        }
        knownInquiryIdsRef.current = new Set(list.map((item) => item.id));
        setInquiries(list);
      }
    } catch (e) {
      if (!isBackground) {
        console.error("Failed to fetch inquiries", e);
      }
    } finally {
      if (!isBackground) setInquiriesLoading(false);
    }
  }, []);

  const handleInquiryUpdated = (updated: AdminInquiry) => {
    setInquiries((prev) =>
      prev.map((inq) => (inq.id === updated.id ? updated : inq))
    );
  };

  const handleInquiryDeleted = (id: string) => {
    setInquiries((prev) => prev.filter((inq) => inq.id !== id));
    if (knownInquiryIdsRef.current) {
      knownInquiryIdsRef.current.delete(id);
    }
  };

  const handleAdminLogout = async () => {
    await logout();
    toast.success("Signed out of Admin Portal.");
    router.push("/login");
  };

  // Modal states
  const [showAddRideModal, setShowAddRideModal] = useState(false);
  const [showEditRideModal, setShowEditRideModal] = useState(false);
  const [showAddBookingModal, setShowAddBookingModal] = useState(false);
  const [showAddLocationModal, setShowAddLocationModal] = useState(false);
  
  // Selected ride for editing
  const [editingRideSlug, setEditingRideSlug] = useState<string | null>(null);
  const [showRideAdvanced, setShowRideAdvanced] = useState(false);

  // Form states - Ride (numeric inputs kept as strings so clearing never sticks at 0)
  const [rideForm, setRideForm] = useState(emptyRideForm);

  // Form states - Booking
  const [bookingForm, setBookingForm] = useState({
    userName: "",
    userEmail: "",
    userPhone: "",
    eventType: "Corporate Event",
    guests: 50,
    selectedRides: [] as string[],
    distanceSlab: "inside" as "inside" | "medium" | "far",
    totalPrice: 150000,
    date: new Date().toISOString().split("T")[0],
    status: "Pending" as "Pending" | "Confirmed",
  });

  // Form states - Location
  const [locationForm, setLocationForm] = useState({
    name: "",
    city: "Jaipur",
    address: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lat: 26.9124,
    lng: 75.7873,
    gmapsLink: "",
    details: "",
    isFeaturedCountdown: false,
  });

  useEffect(() => {
    setMounted(true);
    checkSession().then((verifiedAdmin) => {
      if (verifiedAdmin) {
        fetchBookings();
        fetchRides();
        fetchLocations();
        fetchInquiries();
      }
    });
  }, [checkSession, fetchBookings, fetchRides, fetchLocations, fetchInquiries]);

  // Redirect if session check confirms user is not an authenticated admin
  useEffect(() => {
    if (mounted && sessionChecked && !isAdmin) {
      router.replace("/login?next=/admin");
    }
  }, [mounted, sessionChecked, isAdmin, router]);

  // Poll for new enquiries every 30s when page is visible
  useEffect(() => {
    if (!mounted || !isAdmin) return;
    const interval = window.setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchInquiries(true);
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [mounted, isAdmin, fetchInquiries]);

  if (!mounted || !sessionChecked || !isAdmin) {
    return (
      <div className="relative flex min-h-screen flex-col bg-deep-purple">
        <Header />
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent-yellow border-t-transparent" />
          <p className="text-xs text-white/60">Verifying admin session...</p>
        </div>
        <Footer />
      </div>
    );
  }

  const totalInquiriesCount = inquiries.length;
  const newInquiriesCount = inquiries.filter((i) => i.status === "New").length;
  const pendingInquiriesCount = inquiries.filter((i) => i.status === "Pending").length;
  const contactedInquiriesCount = inquiries.filter((i) => i.status === "Contacted").length;
  const completedInquiriesCount = inquiries.filter((i) => i.status === "Completed").length;

  // Stats calculation
  const totalRevenue = bookings
    .filter((b) => b.status === "Confirmed")
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const pendingBookingsCount = bookings.filter((b) => b.status === "Pending").length;
  const activeAttractionsCount = rides.length;
  const averageBookingValue = bookings.length > 0 
    ? Math.round(bookings.reduce((sum, b) => sum + b.totalPrice, 0) / bookings.length) 
    : 0;

  // Bookings filtering
  const filteredBookings = bookings.filter((b) => {
    const query = searchQuery.toLowerCase();
    return (
      b.id.toLowerCase().includes(query) ||
      (b.userName || "").toLowerCase().includes(query) ||
      (b.userEmail || "").toLowerCase().includes(query) ||
      (b.eventType || "").toLowerCase().includes(query)
    );
  });

  // Unique users list derived from bookings
  const userStatsMap = new Map<string, { name: string; email: string; phone: string; count: number; totalPaid: number }>();
  bookings.forEach((b) => {
    const email = b.userEmail || "guest@naazamusement.com";
    const existing = userStatsMap.get(email);
    const paid = b.status === "Confirmed" ? b.totalPrice : 0;
    if (existing) {
      userStatsMap.set(email, {
        name: b.userName || existing.name,
        email,
        phone: b.userPhone || existing.phone,
        count: existing.count + 1,
        totalPaid: existing.totalPaid + paid,
      });
    } else {
      userStatsMap.set(email, {
        name: b.userName || "Guest Customer",
        email,
        phone: b.userPhone || "N/A",
        count: 1,
        totalPaid: paid,
      });
    }
  });
  const derivedUsers = Array.from(userStatsMap.values());

  // Form submission - Add Ride
  const handleAddRideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = rideForm.name.trim();
    const autoSlug = rideForm.slug.trim() || slugifyRideName(cleanName);
    if (!cleanName || !autoSlug) {
      toast.error("Please enter a valid Ride Name.");
      return;
    }
    const pricePaise = rupeesStrToPaise(rideForm.priceRupees);
    if (!Number.isFinite(pricePaise)) {
      toast.error("Please enter a valid Price (₹).");
      return;
    }
    const minAgeTrimmed = rideForm.minAge.trim();
    const minAgeNum = minAgeTrimmed === "" ? NaN : Number(minAgeTrimmed);
    if (!Number.isFinite(minAgeNum) || minAgeNum < 0) {
      toast.error("Please enter a valid Min Age.");
      return;
    }
    const capTrimmed = rideForm.capacity.trim();
    const capacityNum = capTrimmed === "" ? 0 : Number(capTrimmed);
    if (!Number.isFinite(capacityNum) || capacityNum < 0) {
      toast.error("Please enter a valid Capacity.");
      return;
    }
    const success = await addRide({
      name: cleanName,
      slug: autoSlug,
      nameHi: rideForm.nameHi,
      thrill: rideForm.thrill,
      minAge: minAgeNum,
      capacity: capacityNum,
      pricePaise,
      duration: rideForm.duration,
      tagline: rideForm.tagline,
      description: rideForm.description,
      image: rideForm.image,
      tint: rideForm.tint,
    });
    
    if (success) {
      toast.success(`${cleanName} added to rides store!`);
      setShowAddRideModal(false);
      setShowRideAdvanced(false);
      setRideForm(emptyRideForm);
    } else {
      toast.error("Failed to add ride. Please check connection.");
    }
  };

  // Form submission - Edit Ride
  const handleEditRideClick = (ride: Ride) => {
    setEditingRideSlug(ride.slug);
    setShowRideAdvanced(false);
    setRideForm({
      name: ride.name,
      slug: ride.slug,
      nameHi: ride.nameHi,
      thrill: ride.thrill,
      minAge: Number.isFinite(ride.minAge) ? String(ride.minAge) : "",
      capacity: Number.isFinite(ride.capacity) ? String(ride.capacity) : "",
      priceRupees: paiseToRupeesStr(ride.pricePaise),
      duration: ride.duration,
      tagline: ride.tagline,
      description: ride.description,
      image: ride.image,
      tint: ride.tint,
    });
    setShowEditRideModal(true);
  };

  const handleEditRideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRideSlug) return;
    const cleanName = rideForm.name.trim();
    if (!cleanName) {
      toast.error("Please enter a valid Ride Name.");
      return;
    }
    const pricePaise = rupeesStrToPaise(rideForm.priceRupees);
    if (!Number.isFinite(pricePaise)) {
      toast.error("Please enter a valid Price (₹).");
      return;
    }
    const minAgeTrimmed = rideForm.minAge.trim();
    const minAgeNum = minAgeTrimmed === "" ? NaN : Number(minAgeTrimmed);
    if (!Number.isFinite(minAgeNum) || minAgeNum < 0) {
      toast.error("Please enter a valid Min Age.");
      return;
    }
    const capTrimmed = rideForm.capacity.trim();
    const capacityNum = capTrimmed === "" ? 0 : Number(capTrimmed);
    if (!Number.isFinite(capacityNum) || capacityNum < 0) {
      toast.error("Please enter a valid Capacity.");
      return;
    }
    const success = await updateRide(editingRideSlug, {
      name: cleanName,
      slug: editingRideSlug,
      nameHi: rideForm.nameHi,
      thrill: rideForm.thrill,
      minAge: minAgeNum,
      capacity: capacityNum,
      pricePaise,
      duration: rideForm.duration,
      tagline: rideForm.tagline,
      description: rideForm.description,
      image: rideForm.image,
      tint: rideForm.tint,
    });
    if (success) {
      toast.success(`${cleanName} updated successfully!`);
      setShowEditRideModal(false);
      setShowRideAdvanced(false);
      setEditingRideSlug(null);
    } else {
      toast.error("Failed to update ride. Please check connection.");
    }
  };

  // Form submission - Add Booking
  const handleAddBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingForm.userName || !bookingForm.userPhone) {
      toast.error("Please fill customer details");
      return;
    }
    addBooking({
      date: new Date(bookingForm.date).toISOString(),
      eventType: bookingForm.eventType,
      guests: Number(bookingForm.guests),
      selectedRides: bookingForm.selectedRides,
      distanceSlab: bookingForm.distanceSlab,
      totalPrice: Number(bookingForm.totalPrice),
      userName: bookingForm.userName,
      userEmail: bookingForm.userEmail || "guest@naazamusement.com",
      userPhone: bookingForm.userPhone,
      status: bookingForm.status,
    });
    toast.success("Offline booking successfully registered!");
    setShowAddBookingModal(false);
  };

  const toggleSelectRideInForm = (slug: string) => {
    setBookingForm((prev) => {
      const selected = prev.selectedRides.includes(slug)
        ? prev.selectedRides.filter((s) => s !== slug)
        : [...prev.selectedRides, slug];
      return { ...prev, selectedRides: selected };
    });
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-deep-purple text-white">
      {/* Dynamic Background Glowing effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[5%] left-[-10%] h-[500px] w-[500px] rounded-full bg-accent-magenta/10 blur-[130px]" />
        <div className="absolute bottom-[10%] right-[-10%] h-[500px] w-[500px] rounded-full bg-accent-yellow/5 blur-[130px]" />
      </div>

      <Header />

      <main className="relative flex-1 pt-28 pb-20 md:pt-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          {/* Admin Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/10 pb-8 mb-10">
            <div>
              <span className="font-display text-xs uppercase tracking-[0.25em] text-accent-yellow">
                Management Terminal
              </span>
              <h1 className="font-display text-[42px] leading-tight text-white mt-1">
                ADMIN <span className="text-accent-yellow">PORTAL</span>
              </h1>
            </div>

            {/* Admin Profile indicator, New Enquiry Bell & Logout */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("inquiries");
                  fetchInquiries(false);
                }}
                className="relative inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-white/85 transition hover:border-accent-yellow/50 hover:text-accent-yellow"
                aria-label={`${newInquiriesCount} new enquiries`}
              >
                <Bell className="h-4 w-4 text-accent-yellow" />
                <span>
                  {newInquiriesCount > 0
                    ? `${newInquiriesCount} New Enquir${newInquiriesCount === 1 ? "y" : "ies"}`
                    : "No New Enquiries"}
                </span>
                {newInquiriesCount > 0 && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-yellow opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent-yellow" />
                  </span>
                )}
              </button>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 backdrop-blur-md">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-yellow font-display font-bold text-deep-purple">
                  A
                </div>
                <div>
                  <div className="text-xs font-semibold">
                    {user?.name || "Admin"}
                  </div>
                  <div className="text-[10px] text-white/50">
                    System Administrator
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAdminLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>

          {/* Admin Layout Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8">
            
            {/* Sidebar Navigation */}
            <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-4 lg:pb-0 border-b lg:border-b-0 lg:border-r border-white/10 lg:pr-6 shrink-0">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "dashboard"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </button>
              <button
                onClick={() => setActiveTab("bookings")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "bookings"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Calendar className="h-4 w-4" /> Bookings ({bookings.length})
              </button>
              <button
                onClick={() => setActiveTab("rides")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "rides"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Sliders className="h-4 w-4" /> Rides ({rides.length})
              </button>
              <button
                onClick={() => setActiveTab("users")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "users"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Users className="h-4 w-4" /> Customers ({derivedUsers.length})
              </button>
              <button
                onClick={() => { setActiveTab("locations"); }}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "locations"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" /> Melas / Locations
              </button>
              <button
                onClick={() => { setActiveTab("inquiries"); fetchInquiries(); }}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 relative ${
                  activeTab === "inquiries"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <MessageSquare className="h-4 w-4" /> Inquiries
                {inquiries.filter(i => i.status === "New").length > 0 && (
                  <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === "inquiries" ? "bg-deep-purple text-accent-yellow" : "bg-accent-yellow text-deep-purple"
                  }`}>
                    {inquiries.filter(i => i.status === "New").length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("content")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "content"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Layers className="h-4 w-4" /> Content
              </button>
              <button
                onClick={() => setActiveTab("operators")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "operators"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <QrCode className="h-4 w-4" /> Ride Operators
              </button>
              <button
                onClick={() => setActiveTab("counter-staff")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "counter-staff"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Ticket className="h-4 w-4" /> Counter Staff
              </button>
              <button
                onClick={() => setActiveTab("shifts")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "shifts"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Wallet className="h-4 w-4" /> Shift Hisaab
              </button>
              <button
                onClick={() => setActiveTab("free-pass")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "free-pass"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Gift className="h-4 w-4" /> Free Pass &amp; Sales
              </button>
              <button
                onClick={() => setActiveTab("hisaab")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "hisaab"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <BarChart3 className="h-4 w-4" /> Aaj ka Hisaab
              </button>
              <button
                onClick={() => setActiveTab("labour")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-display text-sm tracking-wider uppercase shrink-0 ${
                  activeTab === "labour"
                    ? "bg-accent-yellow text-deep-purple shadow-lg shadow-accent-yellow/15"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <Users className="h-4 w-4" /> Labour
              </button>
            </div>

            {/* Sub-tab Content Area */}
            <div className="min-h-[500px]">
              
              {/* --- DASHBOARD TAB --- */}
              {activeTab === "dashboard" && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* Quick Actions */}
                  <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                    <div>
                      <h2 className="font-display text-xl tracking-wide text-white uppercase">
                        Business Enquiries Overview
                      </h2>
                      <p className="text-xs text-white/55">
                        Live summary of incoming customer and event organiser enquiries.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("inquiries");
                          fetchInquiries(false);
                        }}
                        className="border border-accent-yellow/40 bg-accent-yellow/10 hover:bg-accent-yellow text-accent-yellow hover:text-deep-purple font-display px-5 py-2.5 rounded-xl transition flex items-center justify-center gap-2 uppercase tracking-wide text-sm"
                      >
                        <MessageSquare className="h-4 w-4" /> Manage Enquiries
                      </button>
                      <Link
                        href="/admin/scanner"
                        className="bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display px-5 py-2.5 rounded-xl transition flex items-center justify-center gap-2 uppercase tracking-wide text-sm shadow-[0_4px_16px_rgba(238,167,39,0.3)]"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Ticket Scanner
                      </Link>
                    </div>
                  </div>

                  {/* Business Enquiry 5-Card Overview */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-accent-yellow/40"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/55">
                          Total Enquiries
                        </span>
                        <Inbox className="h-4 w-4 text-accent-yellow" />
                      </div>
                      <div className="mt-3 font-mono-ibm text-2xl font-bold text-white">
                        {totalInquiriesCount}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="rounded-2xl border border-orange-500/25 bg-orange-500/[0.05] p-5 text-left transition hover:border-orange-400/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-orange-200/80">
                          New Enquiries
                        </span>
                        <Bell className="h-4 w-4 text-orange-300" />
                      </div>
                      <div className="mt-3 font-mono-ibm text-2xl font-bold text-orange-300">
                        {newInquiriesCount}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.05] p-5 text-left transition hover:border-amber-300/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">
                          Pending Enquiries
                        </span>
                        <Clock className="h-4 w-4 text-amber-300" />
                      </div>
                      <div className="mt-3 font-mono-ibm text-2xl font-bold text-amber-300">
                        {pendingInquiriesCount}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="rounded-2xl border border-sky-400/25 bg-sky-400/[0.05] p-5 text-left transition hover:border-sky-300/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-200/80">
                          Contacted Enquiries
                        </span>
                        <PhoneCall className="h-4 w-4 text-sky-300" />
                      </div>
                      <div className="mt-3 font-mono-ibm text-2xl font-bold text-sky-300">
                        {contactedInquiriesCount}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="col-span-2 sm:col-span-1 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.05] p-5 text-left transition hover:border-emerald-300/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                          Completed Enquiries
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      </div>
                      <div className="mt-3 font-mono-ibm text-2xl font-bold text-emerald-300">
                        {completedInquiriesCount}
                      </div>
                    </button>
                  </div>

                  {/* Recent Business Enquiries Summary */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-md">
                    <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4">
                      <h3 className="font-display text-lg tracking-wide">
                        RECENT BUSINESS ENQUIRIES
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("inquiries")}
                        className="text-xs font-medium text-accent-yellow hover:underline"
                      >
                        View All ({totalInquiriesCount})
                      </button>
                    </div>
                    {inquiries.length === 0 ? (
                      <div className="py-8 text-center text-xs text-white/45">
                        No enquiries submitted yet.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {inquiries.slice(0, 4).map((inq) => (
                          <div
                            key={inq.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3.5"
                          >
                            <div>
                              <div className="text-xs font-bold text-white">
                                {inq.name}{" "}
                                <span className="font-normal text-white/50">
                                  · {inq.eventCity}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11px] text-white/55">
                                {inq.packageName} · {inq.phone}
                              </div>
                            </div>
                            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-yellow">
                              {inq.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Dashboard Stats Panel */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Stat Card 1 */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-md relative overflow-hidden group">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">Total Revenue</span>
                        <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-400">
                          <DollarSign className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="font-mono-ibm text-2xl font-bold mt-4 text-white">
                        ₹{totalRevenue.toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] text-white/40 mt-1 flex items-center gap-1">
                        <TrendingUp className="h-3 w-3 text-green-400" /> confirmed bookings total
                      </div>
                    </div>

                    {/* Stat Card 2 */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-md relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">Pending Requests</span>
                        <div className="h-8 w-8 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-400">
                          <RefreshCw className="h-4 w-4 animate-spin" style={{ animationDuration: "8s" }} />
                        </div>
                      </div>
                      <div className="font-mono-ibm text-2xl font-bold mt-4 text-accent-yellow">
                        {pendingBookingsCount}
                      </div>
                      <div className="text-[10px] text-white/40 mt-1">Inquiries awaiting approval</div>
                    </div>

                    {/* Stat Card 3 */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-md relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">Average Order</span>
                        <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
                          <Briefcase className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="font-mono-ibm text-2xl font-bold mt-4 text-white">
                        ₹{averageBookingValue.toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] text-white/40 mt-1">Value per corporate setup</div>
                    </div>

                    {/* Stat Card 4 */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-md relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">Active Attractions</span>
                        <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                          <Layers className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="font-mono-ibm text-2xl font-bold mt-4 text-white">
                        {activeAttractionsCount}
                      </div>
                      <div className="text-[10px] text-white/40 mt-1">Rides in service catalog</div>
                    </div>
                  </div>

                  {/* Operational Summary Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Recent Inquiries Panel */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-md">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                        <h3 className="font-display text-lg tracking-wide">PENDING INQUIRIES</h3>
                        <span className="text-[10px] bg-white/5 px-2.5 py-1 rounded-full text-white/70">
                          Needs Confirmation
                        </span>
                      </div>
                      {bookings.filter((b) => b.status === "Pending").length === 0 ? (
                        <div className="text-center py-10 text-white/40 text-xs">
                          All inquiries have been reviewed and confirmed!
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {bookings
                            .filter((b) => b.status === "Pending")
                            .slice(0, 4)
                            .map((b) => (
                              <div key={b.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04]">
                                <div>
                                  <div className="text-xs font-bold text-white uppercase">{b.userName}</div>
                                  <div className="text-[10px] text-white/50 mt-0.5">{b.eventType} — {b.guests} Guests</div>
                                </div>
                                <div className="text-right">
                                  <div className="text-xs font-bold text-accent-yellow font-mono">
                                    ₹{b.totalPrice.toLocaleString("en-IN")}
                                  </div>
                                  {isAdmin && (
                                    <button
                                      onClick={() => {
                                        updateBookingStatus(b.id, "Confirmed");
                                        toast.success(`Booking ${b.id} Confirmed!`);
                                      }}
                                      className="text-[9px] font-bold text-green-400 uppercase tracking-wider hover:underline block mt-1"
                                    >
                                      Confirm now
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Quick System Stats */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="border-b border-white/10 pb-4 mb-4">
                          <h3 className="font-display text-lg tracking-wide">SYSTEM DIAGNOSTICS</h3>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-white/60">Persistent Storage Status</span>
                            <span className="font-semibold text-green-400">Online & Persistent</span>
                          </div>
                           <div className="flex justify-between items-center text-xs">
                            <span className="text-white/60">Customer Database</span>
                            <span className="font-semibold text-white">{derivedUsers.length} entries</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-white/60">Total Active Bookings</span>
                            <span className="font-semibold text-white">{bookings.length} reservations</span>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-white/5 pt-4 mt-6 flex justify-between items-center">
                        <span className="text-[10px] text-white/40 font-mono">SYS-VERSION: v1.1.2-ALPHA</span>
                        <button
                          onClick={() => {
                            resetRides();
                            toast.success("Rides database reset to system defaults!");
                          }}
                          className="text-[10px] font-display uppercase tracking-wider text-accent-yellow hover:underline"
                        >
                          Reset System Rides
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* --- BOOKINGS TAB --- */}
              {activeTab === "bookings" && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Search and action header */}
                  <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by customer name, email, booking ID..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-xs text-white placeholder-white/40 focus:outline-none focus:border-accent-yellow"
                      />
                    </div>

                    <button
                      onClick={() => {
                        if (!isAdmin) {
                          toast.error("Please login as Admin to add offline bookings.");
                          return;
                        }
                        setShowAddBookingModal(true);
                      }}
                      className="bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display text-xs tracking-wider px-5 py-3 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Add Offline Entry
                    </button>
                  </div>

                  {/* Bookings Table / Listing */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-md overflow-hidden">
                    {filteredBookings.length === 0 ? (
                      <div className="text-center py-20 text-white/40 text-xs">
                        No bookings found matching search criteria.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 bg-white/[0.02] text-white/50 font-display tracking-wider uppercase">
                              <th className="p-4 font-normal">Customer</th>
                              <th className="p-4 font-normal">Event Type</th>
                              <th className="p-4 font-normal">Guests</th>
                              <th className="p-4 font-normal">Event Date</th>
                              <th className="p-4 font-normal">Estimated Price</th>
                              <th className="p-4 font-normal">Status</th>
                              <th className="p-4 font-normal text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {filteredBookings.map((b) => (
                              <tr key={b.id} className="hover:bg-white/[0.02] transition">
                                <td className="p-4">
                                  <div className="font-bold text-white uppercase">{b.userName || "Guest User"}</div>
                                  <div className="text-[10px] text-white/50 mt-0.5">{b.userEmail}</div>
                                  <div className="text-[10px] text-white/40 font-mono mt-0.5">{b.userPhone || "No Phone"}</div>
                                </td>
                                <td className="p-4">
                                  <span className="font-medium text-white">{b.eventType}</span>
                                  <div className="text-[9px] text-white/30 uppercase mt-0.5 tracking-wider font-mono">{b.id}</div>
                                </td>
                                <td className="p-4 font-mono text-white/80">{b.guests} Pax</td>
                                <td className="p-4">
                                  {new Date(b.date).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </td>
                                <td className="p-4 font-mono font-bold text-accent-yellow">
                                  ₹{b.totalPrice.toLocaleString("en-IN")}
                                </td>
                                <td className="p-4">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      b.status === "Confirmed"
                                        ? "bg-green-500/10 text-green-400"
                                        : "bg-yellow-500/10 text-yellow-400"
                                    }`}
                                  >
                                    {b.status === "Confirmed" ? (
                                      <>
                                        <CheckCircle2 className="h-3 w-3" /> Confirmed
                                      </>
                                    ) : (
                                      <>
                                        <RefreshCw className="h-3 w-3 animate-spin" style={{ animationDuration: "10s" }} /> Pending
                                      </>
                                    )}
                                  </span>
                                </td>
                                <td className="p-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    {isAdmin && (
                                      <>
                                        <button
                                          onClick={() => {
                                            const newStatus = b.status === "Confirmed" ? "Pending" : "Confirmed";
                                            updateBookingStatus(b.id, newStatus);
                                            toast.success(`Booking ${b.id} updated to ${newStatus}`);
                                          }}
                                          title={b.status === "Confirmed" ? "Mark Pending" : "Confirm Booking"}
                                          className={`p-1.5 rounded-lg border transition ${
                                            b.status === "Confirmed"
                                              ? "border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
                                              : "border-green-500/30 text-green-400 hover:bg-green-500/10"
                                          }`}
                                        >
                                          <RefreshCw className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          onClick={() => {
                                            if (confirm("Are you sure you want to delete this booking inquiry?")) {
                                              deleteBooking(b.id);
                                              toast.info(`Deleted booking ${b.id}`);
                                            }
                                          }}
                                          title="Delete Booking"
                                          className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                    {!isAdmin && (
                                      <span className="text-[10px] text-white/30 italic">Locked</span>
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
              )}

              {/* --- RIDES TAB --- */}
              {activeTab === "rides" && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Action header */}
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-display text-lg tracking-wide uppercase">Attractions Registry</h3>
                      <p className="text-xs text-white/50 mt-0.5">Customize ride properties, pricing, and age requirements.</p>
                    </div>

                    <button
                      onClick={() => {
                        if (!isAdmin) {
                          toast.error("Please login as Admin to add new rides.");
                          return;
                        }
                        setRideForm(emptyRideForm);
                        setShowRideAdvanced(false);
                        setShowAddRideModal(true);
                      }}
                      className="bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display text-xs tracking-wider px-5 py-3 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Register Attraction
                    </button>
                  </div>

                  {/* Rides Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rides.map((ride) => (
                      <div
                        key={ride.slug}
                        className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 flex flex-col justify-between gap-6 hover:bg-white/[0.04] transition group"
                      >
                        <div className="flex gap-4">
                          {/* Ride Mock Image Box with color tint representation */}
                          <div
                            className="h-16 w-16 rounded-xl flex items-center justify-center font-display text-lg font-bold border border-white/10 shrink-0 select-none shadow-inner"
                            style={{ backgroundColor: ride.tint + "20", color: ride.tint }}
                          >
                            {ride.name.substring(0, 2).toUpperCase()}
                          </div>
                          
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-display text-lg tracking-wide text-white uppercase truncate">{ride.name}</h4>
                              <span className="text-[9px] px-2 py-0.5 bg-white/5 rounded-full text-white/60 font-mono">
                                {ride.thrill}
                              </span>
                            </div>
                            <p className="text-[10px] text-white/40 tracking-wider font-mono uppercase mt-0.5">Slug: {ride.slug}</p>
                            <p className="text-xs text-white/70 mt-2 line-clamp-2">{ride.description}</p>
                          </div>
                        </div>

                        {/* Stats & Actions */}
                        <div className="flex justify-between items-center border-t border-white/5 pt-4">
                          <div className="grid grid-cols-3 gap-x-6 gap-y-1">
                            <div>
                              <span className="text-[9px] text-white/40 block">Daily Price</span>
                              <span className="text-xs font-mono font-bold text-accent-yellow">
                                ₹{(ride.pricePaise / 100).toLocaleString("en-IN")}
                              </span>
                            </div>
                            <div>
                              <span className="text-[9px] text-white/40 block">Capacity</span>
                              <span className="text-xs font-semibold text-white/80">{ride.capacity} / cycle</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-white/40 block">Min Age</span>
                              <span className="text-xs font-semibold text-white/80">{ride.minAge}+ yrs</span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {isAdmin ? (
                              <>
                                <button
                                  onClick={() => handleEditRideClick(ride)}
                                  title="Edit Ride Parameters"
                                  className="p-2 rounded-lg border border-white/10 hover:bg-white/10 text-white/80 transition"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(`Remove "${ride.name}" from service registry?`)) {
                                      deleteRide(ride.slug);
                                      toast.info(`Deleted ride ${ride.name}`);
                                    }
                                  }}
                                  title="Remove Ride"
                                  className="p-2 rounded-lg border border-red-500/20 hover:bg-red-500/10 text-red-400 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] text-white/30 italic">Locked</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* --- CUSTOMERS TAB --- */}
              {activeTab === "users" && (
                <div className="space-y-6 animate-fadeIn">
                  <div>
                    <h3 className="font-display text-lg tracking-wide uppercase">Customer Directory</h3>
                    <p className="text-xs text-white/50 mt-0.5">Contact details and booking activities of registered park visitors.</p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-md overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/10 bg-white/[0.02] text-white/50 font-display tracking-wider uppercase">
                            <th className="p-4 font-normal">Name</th>
                            <th className="p-4 font-normal">Email Address</th>
                            <th className="p-4 font-normal">Phone Contact</th>
                            <th className="p-4 font-normal">Total Reservations</th>
                            <th className="p-4 font-normal text-right">Acquisition Spent</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {derivedUsers.map((cust) => (
                            <tr key={cust.email} className="hover:bg-white/[0.02] transition">
                              <td className="p-4 font-bold text-white uppercase">{cust.name}</td>
                              <td className="p-4 text-white/80 font-mono">{cust.email}</td>
                              <td className="p-4 text-white/80 font-mono">{cust.phone}</td>
                              <td className="p-4 text-white/80 font-mono">{cust.count} bookings</td>
                              <td className="p-4 text-right font-mono font-bold text-green-400">
                                ₹{cust.totalPaid.toLocaleString("en-IN")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- LOCATIONS TAB --- */}
              {activeTab === "locations" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-display text-lg tracking-wide uppercase">Active Melas & Locations</h3>
                      <p className="text-xs text-white/50 mt-0.5">Manage event locations and override ride prices for specific melas.</p>
                    </div>
                    <button
                      onClick={() => {
                        if (!isAdmin) { toast.error("Admin only"); return; }
                        setShowAddLocationModal(true);
                      }}
                      className="bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display text-xs px-5 py-3 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Add Location
                    </button>
                  </div>
                  
                  <div className="space-y-6">
                    {locations.map((loc) => (
                      <div key={loc.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h4 className="font-display text-xl text-white flex items-center gap-2">
                              {loc.name}
                              {loc.isActive ? (
                                <span className="bg-green-500/10 text-green-400 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest font-bold">Live</span>
                              ) : (
                                <span className="bg-red-500/10 text-red-400 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest font-bold">Closed</span>
                              )}
                            </h4>
                            <p className="text-xs text-white/50 mt-1">{loc.city} • {loc.address}</p>
                            <p className="text-[10px] text-white/40 font-mono mt-1">
                              {new Date(loc.startDate).toLocaleDateString()} - {new Date(loc.endDate).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                updateLocation(loc.id, { isFeaturedCountdown: !loc.isFeaturedCountdown });
                                toast.success(loc.isFeaturedCountdown ? "Removed from featured countdown" : "Featured on homepage countdown");
                              }}
                              className={`px-3 py-1.5 rounded-lg border text-xs transition ${
                                loc.isFeaturedCountdown 
                                  ? "bg-accent-yellow/20 border-accent-yellow text-accent-yellow"
                                  : "border-white/10 text-white/80 hover:bg-white/5"
                              }`}
                            >
                              {loc.isFeaturedCountdown ? "★ Featured" : "☆ Feature"}
                            </button>
                            <button
                              onClick={() => {
                                updateLocation(loc.id, { isActive: !loc.isActive });
                              }}
                              className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-white/80 hover:bg-white/5"
                            >
                              Toggle Status
                            </button>
                            <button
                              onClick={() => {
                                if (confirm("Delete this location?")) deleteLocation(loc.id);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-red-500/20 text-xs text-red-400 hover:bg-red-500/10"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <div className="border-t border-white/5 pt-4">
                          <h5 className="font-display text-sm text-white/70 mb-4">Location Specific Ride Pricing</h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {rides.map((rideInfo) => {
                              const existingPricingIndex = loc.ridePricing.findIndex(rp => rp.rideSlug === rideInfo.slug);
                              const existingPricing = existingPricingIndex >= 0 ? loc.ridePricing[existingPricingIndex] : null;
                              
                              const currentPricePaise = existingPricing ? existingPricing.pricePaise : rideInfo.pricePaise;

                              return (
                                <div key={rideInfo.slug} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                                  <div>
                                    <div className="text-xs font-bold text-white">{rideInfo.name}</div>
                                    <div className="text-[10px] text-white/40">Base: ₹{rideInfo.pricePaise / 100}</div>
                                  </div>
                                  <div className="flex flex-col items-end gap-1">
                                    <input 
                                      type="number"
                                      className="w-20 bg-black/50 border border-white/10 rounded px-2 py-1 text-xs text-accent-yellow font-mono text-right"
                                      value={currentPricePaise / 100}
                                      onChange={(e) => {
                                        const newPricePaise = Number(e.target.value) * 100;
                                        const newPricing = [...loc.ridePricing];
                                        
                                        if (existingPricingIndex >= 0) {
                                          newPricing[existingPricingIndex] = { ...newPricing[existingPricingIndex], pricePaise: newPricePaise };
                                        } else {
                                          newPricing.push({ rideSlug: rideInfo.slug, pricePaise: newPricePaise, isActive: true });
                                        }
                                        
                                        updateLocation(loc.id, { ridePricing: newPricing });
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                            
                            {rides.length === 0 && (
                              <div className="text-center py-4 text-white/30 text-[10px] col-span-full">
                                No rides available. Add rides from the "RIDES" tab first.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {locations.length === 0 && (
                      <div className="text-center py-10 text-white/40 text-xs border border-dashed border-white/10 rounded-2xl">
                        No locations added yet. Click 'Add Location' to create your first mela.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* --- LABOUR TAB --- */}
              {activeTab === "labour" && <LabourManager />}

              {/* --- BUSINESS INQUIRIES TAB --- */}
              {activeTab === "inquiries" && (
                <InquiriesManager
                  inquiries={inquiries}
                  loading={inquiriesLoading}
                  emailConfigured={emailConfigured}
                  onRefresh={() => fetchInquiries(false)}
                  onUpdated={handleInquiryUpdated}
                  onDeleted={handleInquiryDeleted}
                />
              )}

              {/* --- CONTENT TAB --- */}
              {activeTab === "content" && (
                <div className="animate-fadeIn">
                  <ContentManager />
                </div>
              )}

              {/* --- RIDE OPERATORS TAB --- */}
              {activeTab === "operators" && (
                <div className="animate-fadeIn">
                  <OperatorsManager />
                </div>
              )}

              {/* --- COUNTER STAFF TAB --- */}
              {activeTab === "counter-staff" && (
                <div className="animate-fadeIn">
                  <CounterStaffManager />
                </div>
              )}

              {/* --- SHIFT HISAAB TAB --- */}
              {activeTab === "shifts" && (
                <div className="animate-fadeIn">
                  <ShiftHisaab />
                </div>
              )}

              {/* --- FREE PASS & SALES TAB --- */}
              {activeTab === "free-pass" && (
                <div className="animate-fadeIn">
                  <SalesAndFreePass
                    rides={rides.map((r) => ({ slug: r.slug, name: r.name }))}
                  />
                </div>
              )}

              {/* --- AAJ KA HISAAB TAB --- */}
              {activeTab === "hisaab" && (
                <div className="animate-fadeIn">
                  <ScanHisaab />
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      {/* --- ADD RIDE MODAL --- */}
      <AnimatePresence>
        {showAddRideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-deep-purple p-6 shadow-2xl overflow-y-auto max-h-[85vh]"
            >
              <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
                <h3 className="font-display text-xl uppercase tracking-wide">Register New Attraction</h3>
                <button onClick={() => setShowAddRideModal(false)} className="text-white/40 hover:text-white">
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleAddRideSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Ride Name</label>
                    <input
                      type="text"
                      required
                      value={rideForm.name}
                      onChange={(e) => setRideForm({ ...rideForm, name: e.target.value, slug: slugifyRideName(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="e.g. Break Dance"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Hindi Name</label>
                    <input
                      type="text"
                      value={rideForm.nameHi}
                      onChange={(e) => setRideForm({ ...rideForm, nameHi: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="e.g. ब्रेक डांस"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Photo</label>
                  <div className="flex gap-2 items-center">
                    {rideForm.image && (
                      <img
                        src={rideForm.image}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover border border-white/10 shrink-0 bg-black/30"
                      />
                    )}
                    <input
                      type="text"
                      value={rideForm.image}
                      onChange={(e) => setRideForm({ ...rideForm, image: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="/image.jpg"
                    />
                    <CloudinaryUploadButton
                      folder="naaz-amusement/rides"
                      onUploaded={(url) => setRideForm((current) => ({ ...current, image: url }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Price (₹)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={rideForm.priceRupees}
                      onChange={(e) => setRideForm({ ...rideForm, priceRupees: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="e.g. 50"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Min Age</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={rideForm.minAge}
                      onChange={(e) => setRideForm({ ...rideForm, minAge: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="e.g. 8"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Description</label>
                  <textarea
                    rows={3}
                    value={rideForm.description}
                    onChange={(e) => setRideForm({ ...rideForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                    placeholder="Short description of the ride..."
                  />
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => setShowRideAdvanced((v) => !v)}
                    aria-expanded={showRideAdvanced}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-white/70 hover:text-white transition"
                  >
                    <span>Advanced</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${showRideAdvanced ? "rotate-180" : ""}`} />
                  </button>
                  {showRideAdvanced && (
                    <div className="space-y-4 border-t border-white/10 p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Category</label>
                          <select
                            value={rideForm.thrill}
                            onChange={(e) => setRideForm({ ...rideForm, thrill: e.target.value as Thrill })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white/80"
                          >
                            <option value="Family" className="bg-deep-purple">Family</option>
                            <option value="Medium" className="bg-deep-purple">Medium</option>
                            <option value="Wild" className="bg-deep-purple">Wild</option>
                            <option value="Extreme" className="bg-deep-purple">Extreme</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Capacity</label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={rideForm.capacity}
                            onChange={(e) => setRideForm({ ...rideForm, capacity: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                            placeholder="e.g. 24"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Duration</label>
                          <input
                            type="text"
                            value={rideForm.duration}
                            onChange={(e) => setRideForm({ ...rideForm, duration: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                            placeholder="e.g. 4 min"
                          />
                        </div>
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Color</label>
                          <input
                            type="text"
                            value={rideForm.tint}
                            onChange={(e) => setRideForm({ ...rideForm, tint: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                            placeholder="#210C6D"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Tagline</label>
                        <input
                          type="text"
                          value={rideForm.tagline}
                          onChange={(e) => setRideForm({ ...rideForm, tagline: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                          placeholder="Short tagline..."
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddRideModal(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display uppercase tracking-wider rounded-lg transition"
                  >
                    Confirm & Register
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- EDIT RIDE MODAL --- */}
      <AnimatePresence>
        {showEditRideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-deep-purple p-6 shadow-2xl overflow-y-auto max-h-[85vh]"
            >
              <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
                <h3 className="font-display text-xl uppercase tracking-wide">Edit Ride</h3>
                <button onClick={() => { setShowEditRideModal(false); setShowRideAdvanced(false); setEditingRideSlug(null); }} className="text-white/40 hover:text-white">
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleEditRideSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Ride Name</label>
                    <input
                      type="text"
                      required
                      value={rideForm.name}
                      onChange={(e) => setRideForm({ ...rideForm, name: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Hindi Name</label>
                    <input
                      type="text"
                      value={rideForm.nameHi}
                      onChange={(e) => setRideForm({ ...rideForm, nameHi: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Photo</label>
                  <div className="flex gap-2 items-center">
                    {rideForm.image && (
                      <img
                        src={rideForm.image}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover border border-white/10 shrink-0 bg-black/30"
                      />
                    )}
                    <input
                      type="text"
                      value={rideForm.image}
                      onChange={(e) => setRideForm({ ...rideForm, image: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="/image.jpg"
                    />
                    <CloudinaryUploadButton
                      folder="naaz-amusement/rides"
                      onUploaded={(url) => setRideForm((current) => ({ ...current, image: url }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Price (₹)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={rideForm.priceRupees}
                      onChange={(e) => setRideForm({ ...rideForm, priceRupees: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="e.g. 50"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Min Age</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={rideForm.minAge}
                      onChange={(e) => setRideForm({ ...rideForm, minAge: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                      placeholder="e.g. 8"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Description</label>
                  <textarea
                    rows={3}
                    value={rideForm.description}
                    onChange={(e) => setRideForm({ ...rideForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                  />
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => setShowRideAdvanced((v) => !v)}
                    aria-expanded={showRideAdvanced}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-white/70 hover:text-white transition"
                  >
                    <span>Advanced</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${showRideAdvanced ? "rotate-180" : ""}`} />
                  </button>
                  {showRideAdvanced && (
                    <div className="space-y-4 border-t border-white/10 p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Category</label>
                          <select
                            value={rideForm.thrill}
                            onChange={(e) => setRideForm({ ...rideForm, thrill: e.target.value as Thrill })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white/80"
                          >
                            <option value="Family" className="bg-deep-purple">Family</option>
                            <option value="Medium" className="bg-deep-purple">Medium</option>
                            <option value="Wild" className="bg-deep-purple">Wild</option>
                            <option value="Extreme" className="bg-deep-purple">Extreme</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Capacity</label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={rideForm.capacity}
                            onChange={(e) => setRideForm({ ...rideForm, capacity: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                            placeholder="e.g. 24"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Duration</label>
                          <input
                            type="text"
                            value={rideForm.duration}
                            onChange={(e) => setRideForm({ ...rideForm, duration: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Color</label>
                          <input
                            type="text"
                            value={rideForm.tint}
                            onChange={(e) => setRideForm({ ...rideForm, tint: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Tagline</label>
                        <input
                          type="text"
                          value={rideForm.tagline}
                          onChange={(e) => setRideForm({ ...rideForm, tagline: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none focus:border-accent-yellow text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => { setShowEditRideModal(false); setShowRideAdvanced(false); setEditingRideSlug(null); }}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display uppercase tracking-wider rounded-lg transition"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- ADD BOOKING/INQUIRY MODAL --- */}
      <AnimatePresence>
        {showAddBookingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg rounded-2xl border border-white/10 bg-deep-purple p-6 shadow-2xl overflow-y-auto max-h-[85vh]"
            >
              <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
                <h3 className="font-display text-xl uppercase tracking-wide">Register Offline Reservation</h3>
                <button onClick={() => setShowAddBookingModal(false)} className="text-white/40 hover:text-white">
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleAddBookingSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Customer Name</label>
                    <input
                      type="text"
                      required
                      value={bookingForm.userName}
                      onChange={(e) => setBookingForm({ ...bookingForm, userName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none"
                      placeholder="Customer full name"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Customer Contact Phone</label>
                    <input
                      type="text"
                      required
                      value={bookingForm.userPhone}
                      onChange={(e) => setBookingForm({ ...bookingForm, userPhone: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none"
                      placeholder="e.g. 9876543210"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Customer Email</label>
                  <input
                    type="email"
                    value={bookingForm.userEmail}
                    onChange={(e) => setBookingForm({ ...bookingForm, userEmail: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none"
                    placeholder="customer@email.com (defaults to guest)"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Event Type</label>
                    <select
                      value={bookingForm.eventType}
                      onChange={(e) => setBookingForm({ ...bookingForm, eventType: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none text-white/80"
                    >
                      <option value="Corporate Event" className="bg-deep-purple">Corporate Event</option>
                      <option value="Birthday Party" className="bg-deep-purple">Birthday Party</option>
                      <option value="School Trip" className="bg-deep-purple">School Trip</option>
                      <option value="Wedding Carnival" className="bg-deep-purple">Wedding Carnival</option>
                      <option value="Other" className="bg-deep-purple">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Expected Guests</label>
                    <input
                      type="number"
                      value={bookingForm.guests}
                      onChange={(e) => setBookingForm({ ...bookingForm, guests: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Target Date</label>
                    <input
                      type="date"
                      value={bookingForm.date}
                      onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 text-white/80"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Distance Setup Slab</label>
                    <select
                      value={bookingForm.distanceSlab}
                      onChange={(e) => setBookingForm({ ...bookingForm, distanceSlab: e.target.value as "inside" | "medium" | "far" })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 text-white/80"
                    >
                      <option value="inside" className="bg-deep-purple">Jaipur Limits (₹5,000)</option>
                      <option value="medium" className="bg-deep-purple">50-100 km (₹12,000)</option>
                      <option value="far" className="bg-deep-purple">100+ km (₹25,000)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Total Price Estimate (₹)</label>
                    <input
                      type="number"
                      value={bookingForm.totalPrice}
                      onChange={(e) => setBookingForm({ ...bookingForm, totalPrice: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold mb-1.5">Selected Amusement Rides</label>
                  <div className="grid grid-cols-3 gap-2 border border-white/10 bg-white/5 p-3 rounded-lg max-h-24 overflow-y-auto">
                    {rides.map((r) => (
                      <button
                        key={r.slug}
                        type="button"
                        onClick={() => toggleSelectRideInForm(r.slug)}
                        className={`px-2 py-1 rounded border text-[10px] font-medium transition truncate text-left ${
                          bookingForm.selectedRides.includes(r.slug)
                            ? "bg-accent-yellow border-accent-yellow text-deep-purple"
                            : "border-white/10 hover:bg-white/5 text-white/70"
                        }`}
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-white/50 uppercase tracking-widest text-[9px] mb-1 font-semibold">Inquiry Status</label>
                  <select
                    value={bookingForm.status}
                    onChange={(e) => setBookingForm({ ...bookingForm, status: e.target.value as "Pending" | "Confirmed" })}
                    className="w-full px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 text-white/80"
                  >
                    <option value="Pending" className="bg-deep-purple">Pending Approval</option>
                    <option value="Confirmed" className="bg-deep-purple">Confirmed & Active</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddBookingModal(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-accent-yellow hover:bg-accent-yellow/90 text-deep-purple font-display uppercase tracking-wider rounded-lg transition"
                  >
                    Register Booking
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />
      {/* --- ADD LOCATION MODAL --- */}
      <AnimatePresence>
        {showAddLocationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl rounded-2xl border border-white/10 bg-deep-purple p-6 shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-display text-2xl text-white">Add New Location</h3>
                <button
                  onClick={() => setShowAddLocationModal(false)}
                  className="text-white/40 hover:text-white"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!locationForm.name || !locationForm.city || !locationForm.address) {
                    toast.error("Please fill required fields");
                    return;
                  }
                  
                  const success = await addLocation({
                    ...locationForm,
                    startDate: new Date(locationForm.startDate).toISOString(),
                    endDate: new Date(locationForm.endDate).toISOString(),
                    isActive: true,
                    ridePricing: rides.map(r => ({ rideSlug: r.slug, pricePaise: r.pricePaise, isActive: true }))
                  });
                  
                  if (success) {
                    toast.success("Location added!");
                    setShowAddLocationModal(false);
                    setLocationForm({
                      name: "",
                      city: "Jaipur",
                      address: "",
                      startDate: new Date().toISOString().split("T")[0],
                      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
                      lat: 26.9124,
                      lng: 75.7873,
                      gmapsLink: "",
                      details: "",
                      isFeaturedCountdown: false,
                    });
                  } else {
                    toast.error("Failed to add location. Database connection might be offline.");
                  }
                }} 
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Location Name *</label>
                    <input
                      required
                      type="text"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white"
                      placeholder="e.g. Jaipur Summer Mela"
                      value={locationForm.name}
                      onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">City *</label>
                    <input
                      required
                      type="text"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white"
                      placeholder="e.g. Jaipur"
                      value={locationForm.city}
                      onChange={(e) => setLocationForm({ ...locationForm, city: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Venue Address *</label>
                  <input
                    required
                    type="text"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white"
                    placeholder="e.g. VT Road Ground, Mansarovar"
                    value={locationForm.address}
                    onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                  <input
                    type="checkbox"
                    id="featuredToggle"
                    checked={locationForm.isFeaturedCountdown}
                    onChange={(e) => setLocationForm({ ...locationForm, isFeaturedCountdown: e.target.checked })}
                    className="h-4 w-4 rounded border-white/10 bg-white/5 text-accent-yellow focus:ring-accent-yellow focus:ring-offset-deep-purple"
                  />
                  <label htmlFor="featuredToggle" className="text-xs tracking-wide text-white/80 cursor-pointer">
                    Feature this event on homepage countdown (Will override any currently featured mela)
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Start Date *</label>
                    <input
                      required
                      type="date"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white [color-scheme:dark]"
                      value={locationForm.startDate}
                      onChange={(e) => setLocationForm({ ...locationForm, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">End Date *</label>
                    <input
                      required
                      type="date"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white [color-scheme:dark]"
                      value={locationForm.endDate}
                      onChange={(e) => setLocationForm({ ...locationForm, endDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Latitude (for map) *</label>
                    <input
                      required
                      type="number"
                      step="any"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white"
                      value={locationForm.lat}
                      onChange={(e) => setLocationForm({ ...locationForm, lat: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Longitude (for map) *</label>
                    <input
                      required
                      type="number"
                      step="any"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white"
                      value={locationForm.lng}
                      onChange={(e) => setLocationForm({ ...locationForm, lng: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Google Maps Link</label>
                  <input
                    type="url"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white"
                    placeholder="https://maps.google.com/..."
                    value={locationForm.gmapsLink}
                    onChange={(e) => setLocationForm({ ...locationForm, gmapsLink: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/50 mb-1">Event Details (shown on map)</label>
                  <textarea
                    rows={3}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white resize-none"
                    placeholder="Short description of the mela..."
                    value={locationForm.details}
                    onChange={(e) => setLocationForm({ ...locationForm, details: e.target.value })}
                  />
                </div>

                <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddLocationModal(false)}
                    className="px-6 py-2 rounded-xl text-white/60 hover:text-white hover:bg-white/5 transition font-display uppercase tracking-widest text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-accent-yellow text-deep-purple hover:bg-accent-yellow/90 transition font-display uppercase tracking-widest text-sm font-bold"
                  >
                    Add Location
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
