"use client";

import Image from "next/image";
import { ImageIcon, MapPin } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";
import { pastMelas } from "@/lib/past-melas";
import { useLanguage } from "@/components/shared/language-provider";

export function PastMelas() {
  const { t } = useLanguage();
  const readyMelas = pastMelas.filter((mela) => mela.image.trim().length > 0);
  const isDevPreview =
    readyMelas.length === 0 && process.env.NODE_ENV === "development";

  // Keep this section hidden on live production until real photos are added.
  if (readyMelas.length === 0 && !isDevPreview) {
    return null;
  }

  const displayedMelas = isDevPreview ? pastMelas : readyMelas;

  return (
    <section
      id="past-melas"
      className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06] bg-[#0B061C] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>{t("Past Melas", "पिछले मेले")}</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.5rem)] uppercase leading-[1.03] tracking-wide text-white">
              {t("Recent", "हाल के")}{" "}
              <span className="text-accent-yellow">
                {t("Fairgrounds", "मेले")}
              </span>
            </h2>
          </div>

          {isDevPreview && (
            <span className="inline-flex w-fit items-center rounded-full border border-accent-yellow/40 bg-accent-yellow/10 px-3.5 py-1.5 font-body text-[11px] font-medium text-accent-yellow">
              Local Preview — live site par hidden (photos pending)
            </span>
          )}
        </div>

        <div
          className={
            displayedMelas.length === 2
              ? "mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2"
              : "mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {displayedMelas.map((mela) => (
            <article
              key={mela.slug}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-[#12082B]/70 transition-all duration-300 hover:border-accent-yellow/40"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#070512]">
                {mela.image.trim() ? (
                  <Image
                    src={mela.image}
                    alt={mela.alt || mela.name}
                    fill
                    loading="lazy"
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 border-b border-white/10 bg-white/[0.02] px-4 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/45">
                      <ImageIcon className="h-5 w-5" />
                    </span>
                    <span className="font-body text-xs text-white/45">
                      {t("Photo pending", "फ़ोटो बाकी है")}
                    </span>
                  </div>
                )}

                <span className="absolute top-3 left-3 rounded-full border border-white/15 bg-[#070512]/80 px-3 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-yellow backdrop-blur-sm">
                  {mela.category}
                </span>
              </div>

              <div className="p-5 sm:p-6">
                <h3 className="font-display text-2xl tracking-wide text-white">
                  {mela.name}
                </h3>
                <p className="mt-2 flex items-center gap-1.5 font-body text-xs text-white/65 sm:text-sm">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-yellow" />
                  <span>{mela.location}</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
