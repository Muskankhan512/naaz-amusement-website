"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Settings, Menu, X, User } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useLanguage } from "@/components/shared/language-provider";
import { LanguageToggle } from "@/components/shared/language-toggle";

const navLinks = [
  { label: "Home", hiLabel: "होम", href: "/", sectionId: "home" },
  { label: "About Us", hiLabel: "हमारे बारे में", href: "/#about", sectionId: "about" },
  { label: "Our Rides", hiLabel: "हमारे झूले", href: "/#rides", sectionId: "rides" },
  { label: "Gallery", hiLabel: "गैलरी", href: "/#gallery", sectionId: "gallery" },
  { label: "Events", hiLabel: "मेले व राज्य", href: "/#events", sectionId: "events" },
  { label: "Contact", hiLabel: "संपर्क", href: "/#contact", sectionId: "contact" },
];

export function Header() {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("home");
  const { user, isAdmin, checkSession } = useAuthStore();
  const [hasHydrated, setHasHydrated] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const timer = setTimeout(() => {
      setHasHydrated(true);
      checkSession();
    }, 0);
    return () => clearTimeout(timer);
  }, [checkSession]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);

      if (pathname !== "/") return;
      if (window.scrollY < 100) {
        setActiveSection("home");
        return;
      }

      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 48
      ) {
        setActiveSection("contact");
        return;
      }

      const probeY = window.innerHeight * 0.45;
      let currentId = "home";
      for (const link of navLinks) {
        const el = document.getElementById(link.sectionId);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          currentId = link.sectionId;
        }
      }
      setActiveSection(currentId);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const loggedIn = hasHydrated && Boolean(user);
  const showAdmin = Boolean(hasHydrated && isAdmin);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    link: (typeof navLinks)[number]
  ) => {
    const wasMobileOpen = mobileMenuOpen;
    setMobileMenuOpen(false);
    if (pathname === "/") {
      e.preventDefault();
      const performScroll = () => {
        if (link.sectionId === "home") {
          window.scrollTo({ top: 0, behavior: "smooth" });
          setActiveSection("home");
          return;
        }
        const target = document.getElementById(link.sectionId);
        if (target) {
          const top =
            target.getBoundingClientRect().top + window.scrollY - 72;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
          setActiveSection(link.sectionId);
        }
      };

      if (wasMobileOpen) {
        window.setTimeout(performScroll, 80);
      } else {
        performScroll();
      }
    }
  };

  const checkActive = (link: (typeof navLinks)[number]) => {
    if (pathname === "/") return activeSection === link.sectionId;
    if (link.sectionId === "about" && pathname === "/about") return true;
    if (link.sectionId === "rides" && (pathname === "/attractions" || pathname.startsWith("/rides/"))) return true;
    if (link.sectionId === "contact" && pathname === "/contact") return true;
    return false;
  };

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 z-50 w-full transition-all duration-300",
        scrolled || mobileMenuOpen
          ? "bg-[#080414]/85 backdrop-blur-xl py-3.5 border-b border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
          : "bg-gradient-to-b from-[#06040F]/80 via-[#06040F]/35 to-transparent py-5"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <Link
          href="/"
          onClick={(e) => handleNavClick(e, navLinks[0])}
          className="group flex items-center gap-2.5 focus:outline-none"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-accent-yellow/35 bg-accent-yellow/10 font-display text-base tracking-wider text-accent-yellow transition-colors group-hover:bg-accent-yellow group-hover:text-[#0B061C]">
            NA
          </span>
          <span className="font-display text-xl sm:text-2xl tracking-[0.08em] text-white">
            NAAZ <span className="text-accent-yellow">AMUSEMENT</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7 xl:gap-9">
          {navLinks.map((link) => {
            const isActive = checkActive(link);
            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link)}
                className={cn(
                  "group relative py-1.5 font-body text-[13px] font-medium uppercase tracking-[0.14em] transition-colors duration-200",
                  isActive
                    ? "text-accent-yellow"
                    : "text-white/80 hover:text-white"
                )}
              >
                {t(link.label, link.hiLabel)}
                <span
                  aria-hidden
                  className={cn(
                    "absolute bottom-0 left-0 h-[1.5px] bg-accent-yellow transition-all duration-300",
                    isActive ? "w-full" : "w-0 group-hover:w-full"
                  )}
                />
              </Link>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex items-center gap-3">
          <LanguageToggle />
          {hasHydrated && (
            <Link
              href={loggedIn ? "/profile" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 font-body text-xs font-medium uppercase tracking-[0.12em] text-white/85 transition hover:border-accent-yellow/60 hover:text-accent-yellow"
            >
              <User className="h-3.5 w-3.5" />
              {loggedIn ? `${t("Hi", "नमस्ते")}, ${user?.name.split(" ")[0]}` : t("Sign In", "लॉगिन")}
            </Link>
          )}
          {showAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-accent-yellow/40 bg-accent-yellow/10 px-3.5 py-1.5 font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent-yellow transition hover:bg-accent-yellow hover:text-[#0B061C]"
            >
              <Settings className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle />
          {hasHydrated && (
            <Link
              href={loggedIn ? "/profile" : "/login"}
              className="hidden sm:inline-flex rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-body text-[11px] font-medium uppercase tracking-wider text-white/90 transition hover:border-accent-yellow/50 hover:text-accent-yellow"
            >
              {loggedIn ? `${t("Hi", "नमस्ते")}, ${user?.name.split(" ")[0]}` : t("Sign In", "लॉगिन")}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-white transition hover:border-accent-yellow/50 hover:text-accent-yellow"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/10 bg-[#080414]/95 backdrop-blur-2xl lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl flex-col px-6 py-6">
              {navLinks.map((link) => {
                const isActive = checkActive(link);
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link)}
                    className={cn(
                      "flex items-center justify-between border-b border-white/5 py-3.5 font-body text-sm font-medium uppercase tracking-[0.14em] transition-colors",
                      isActive ? "text-accent-yellow" : "text-white/80 hover:text-accent-yellow"
                    )}
                  >
                    <span>{t(link.label, link.hiLabel)}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-accent-yellow" />}
                  </Link>
                );
              })}

              {hasHydrated && (
                <Link
                  href={loggedIn ? "/profile" : "/login"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 font-body text-xs font-semibold uppercase tracking-widest text-white/90 sm:hidden"
                >
                  <User className="h-4 w-4" />
                  {loggedIn ? `${t("Hi", "नमस्ते")}, ${user?.name.split(" ")[0]}` : t("Sign In", "लॉगिन")}
                </Link>
              )}

              {showAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-accent-yellow/40 bg-accent-yellow/10 px-4 py-3 font-body text-xs font-semibold uppercase tracking-widest text-accent-yellow"
                >
                  <Settings className="h-4 w-4" />
                  Admin Panel
                </Link>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
