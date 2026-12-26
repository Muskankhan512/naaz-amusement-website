"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isNonLocalizedRoute, useLanguage } from "./language-provider";

export function LanguageToggle({ className }: { className?: string }) {
  const pathname = usePathname();
  const { lang, setLang } = useLanguage();

  if (isNonLocalizedRoute(pathname)) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label="Language switch"
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-white/15 bg-white/[0.04] p-0.5 font-body text-[11px] font-semibold leading-none",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={cn(
          "cursor-pointer rounded-full px-2.5 py-1.5 tracking-wide transition-colors",
          lang === "en"
            ? "bg-accent-yellow text-[#0B061C]"
            : "text-white/75 hover:text-white"
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("hi")}
        aria-pressed={lang === "hi"}
        className={cn(
          "cursor-pointer rounded-full px-2.5 py-1.5 transition-colors",
          lang === "hi"
            ? "bg-accent-yellow text-[#0B061C]"
            : "text-white/75 hover:text-white"
        )}
      >
        हिंदी
      </button>
    </div>
  );
}
