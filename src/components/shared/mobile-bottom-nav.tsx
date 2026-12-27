"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FerrisWheel,
  Home,
  Images,
  Phone,
  Settings,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { waLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
  WHATSAPP_DEFAULT_MESSAGE,
  shouldHideFloatingButtons,
} from "./whatsapp-float";
import { useLanguage } from "./language-provider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { isAdmin } = useAuthStore();
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (shouldHideFloatingButtons(pathname)) {
    return null;
  }

  const showAdmin = hasHydrated && Boolean(isAdmin);

  const handleSectionLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    if (pathname !== "/") return;
    e.preventDefault();
    if (sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  };

  const navItems = [
    {
      key: "home",
      label: t("Home", "होम"),
      href: "/",
      icon: Home,
      active: pathname === "/",
    },
    {
      key: "rides",
      label: t("Rides", "झूले"),
      href: "/#rides",
      icon: FerrisWheel,
      active: pathname === "/attractions" || pathname.startsWith("/rides/"),
    },
    {
      key: "gallery",
      label: t("Gallery", "गैलरी"),
      href: "/#gallery",
      icon: Images,
      active: false,
    },
    {
      key: "contact",
      label: t("Contact", "संपर्क"),
      href: "/#contact",
      icon: Phone,
      active: pathname === "/contact",
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-[55] border-t border-white/10 bg-[#080414]/95 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:hidden"
    >
      <ul
        className={cn(
          "mx-auto grid max-w-lg items-center gap-0.5",
          showAdmin ? "grid-cols-6" : "grid-cols-5"
        )}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                onClick={(e) => handleSectionLink(e, item.key)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 font-body text-[10px] font-medium leading-none transition-colors",
                  item.active
                    ? "text-accent-yellow"
                    : "text-white/75 hover:text-white"
                )}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}

        <li>
          <a
            href={waLink(WHATSAPP_DEFAULT_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 font-body text-[10px] font-medium leading-none text-[#25D366] transition-colors hover:text-[#4be384]"
          >
            <svg
              viewBox="0 0 32 32"
              className="h-[19px] w-[19px]"
              fill="currentColor"
              aria-hidden
            >
              <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 0 1-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.29-1.46-1.963a.426.426 0 0 1-.073-.215c0-.33.99-.945.99-1.49 0-.143-.73-2.09-.832-2.335-.143-.372-.214-.487-.6-.487-.187 0-.36-.043-.53-.043-.302 0-.53.115-.746.315-.688.645-1.032 1.318-1.06 2.264v.114c-.015.99.472 1.977 1.017 2.78 1.23 1.82 2.506 3.41 4.554 4.34.616.287 2.035.888 2.722.888.358 0 2.13-.43 2.13-1.59 0-.143-.27-.286-.36-.330-.515-.244-1.36-.66-1.755-.785zM16.32 6.05a8.85 8.85 0 0 0-8.85 8.85c0 1.534.395 3.025 1.146 4.345l-1.404 5.16 5.297-1.318a8.83 8.83 0 0 0 4.04.967h.004a8.85 8.85 0 0 0 8.85-8.85c0-2.36-.916-4.585-2.59-6.26a8.79 8.79 0 0 0-6.26-2.59zm-.04 16.01h-.005a7.13 7.13 0 0 1-3.628-1l-.262-.16-3.143.825.838-3.07-.17-.27a7.16 7.16 0 0 1-1.09-3.79c0-3.95 3.224-7.165 7.165-7.165 1.915 0 3.715.745 5.07 2.1 1.355 1.355 2.1 3.16 2.1 5.07 0 3.945-3.22 7.165-7.16 7.165z" />
            </svg>
            <span className="truncate">WhatsApp</span>
          </a>
        </li>

        {showAdmin && (
          <li>
            <Link
              href="/admin"
              className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 font-body text-[10px] font-medium leading-none text-accent-yellow transition-colors hover:text-[#F5C451]"
            >
              <Settings className="h-[19px] w-[19px]" aria-hidden />
              <span className="truncate">{t("Admin", "एडमिन")}</span>
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
