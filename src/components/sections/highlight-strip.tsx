"use client";

import { Calendar, FerrisWheel, MapPin } from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

const highlights = [
  { label: "Since 1986", hiLabel: "1986 से", icon: Calendar },
  { label: "20+ Rides", hiLabel: "20+ झूले", icon: FerrisWheel },
  { label: "4 States", hiLabel: "4 राज्य", icon: MapPin },
] as const;

export function HighlightStrip() {
  const { t } = useLanguage();
  return (
    <section
      aria-label="Key Highlights"
      className="relative z-20 border-y border-white/10 bg-[#0E0724]/95 backdrop-blur-md"
    >
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <ul className="grid grid-cols-3 items-center divide-x divide-white/10 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-10 sm:gap-y-2 sm:divide-x-0">
          {highlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <li
                key={item.label}
                className="flex items-center justify-center gap-2 px-1 sm:gap-3 sm:px-0"
              >
                {idx > 0 && (
                  <span
                    aria-hidden
                    className="mr-7 hidden h-1.5 w-1.5 rounded-full bg-accent-yellow/70 sm:inline-block"
                  />
                )}
                <Icon
                  aria-hidden
                  className="h-3.5 w-3.5 shrink-0 text-accent-yellow sm:h-4 sm:w-4"
                />
                <span className="font-display text-[0.95rem] uppercase leading-none tracking-[0.08em] text-white sm:text-xl sm:tracking-[0.1em]">
                  {t(item.label, item.hiLabel)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
