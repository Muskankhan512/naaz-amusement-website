"use client";

import { usePathname } from "next/navigation";
import { waLink } from "@/lib/site";

export const WHATSAPP_DEFAULT_MESSAGE =
  "Namaste, mujhe Naaz Amusement ke mela setup ke baare mein jaankari chahiye.";

const HIDDEN_FLOAT_PREFIXES = ["/admin", "/counter", "/scan"];

export function shouldHideFloatingButtons(pathname: string | null): boolean {
  if (!pathname) return false;
  return HIDDEN_FLOAT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function WhatsAppFloat() {
  const pathname = usePathname();

  if (shouldHideFloatingButtons(pathname)) {
    return null;
  }

  return (
    <a
      href={waLink(WHATSAPP_DEFAULT_MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp par Naaz Amusement se jaankari lein"
      className="group fixed bottom-6 right-6 z-[55] hidden h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_28px_-4px_rgba(37,211,102,0.55)] ring-2 ring-white/25 transition-all duration-200 hover:scale-105 hover:bg-[#20bd5a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 sm:flex"
    >
      <span
        role="tooltip"
        className="pointer-events-none absolute right-[calc(100%+12px)] whitespace-nowrap rounded-full bg-white px-3.5 py-1.5 font-body text-xs font-semibold text-deep-purple opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        Chat on WhatsApp
      </span>
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="currentColor" aria-hidden>
        <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 0 1-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.29-1.46-1.963a.426.426 0 0 1-.073-.215c0-.33.99-.945.99-1.49 0-.143-.73-2.09-.832-2.335-.143-.372-.214-.487-.6-.487-.187 0-.36-.043-.53-.043-.302 0-.53.115-.746.315-.688.645-1.032 1.318-1.06 2.264v.114c-.015.99.472 1.977 1.017 2.78 1.23 1.82 2.506 3.41 4.554 4.34.616.287 2.035.888 2.722.888.358 0 2.13-.43 2.13-1.59 0-.143-.27-.286-.36-.330-.515-.244-1.36-.66-1.755-.785zM16.32 6.05a8.85 8.85 0 0 0-8.85 8.85c0 1.534.395 3.025 1.146 4.345l-1.404 5.16 5.297-1.318a8.83 8.83 0 0 0 4.04.967h.004a8.85 8.85 0 0 0 8.85-8.85c0-2.36-.916-4.585-2.59-6.26a8.79 8.79 0 0 0-6.26-2.59zm-.04 16.01h-.005a7.13 7.13 0 0 1-3.628-1l-.262-.16-3.143.825.838-3.07-.17-.27a7.16 7.16 0 0 1-1.09-3.79c0-3.95 3.224-7.165 7.165-7.165 1.915 0 3.715.745 5.07 2.1 1.355 1.355 2.1 3.16 2.1 5.07 0 3.945-3.22 7.165-7.16 7.165z" />
      </svg>
    </a>
  );
}
