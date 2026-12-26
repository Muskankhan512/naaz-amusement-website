"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/shared/language-provider";

type GalleryCategory =
  | "All"
  | "Amusement Rides"
  | "Night Lighting"
  | "Fairground & Kids";

type GalleryItem = {
  src: string;
  alt: string;
  title: string;
  category: Exclude<GalleryCategory, "All">;
};

const galleryItems: GalleryItem[] = [
  {
    src: "/optimized/dragon-train.webp",
    alt: "Naaz Amusement Dragon Train illuminated under night lights",
    title: "Naaz Dragon Train",
    category: "Amusement Rides",
  },
  {
    src: "/optimized/11.webp",
    alt: "Giant Wheel illuminated against the evening sky",
    title: "Giant Wheel",
    category: "Night Lighting",
  },
  {
    src: "/optimized/break-dance.webp",
    alt: "Break Dance ride glowing with multi-coloured carnival lights",
    title: "Break Dance",
    category: "Night Lighting",
  },
  {
    src: "/optimized/13.webp",
    alt: "Tora Tora ride spinning with visitors at night",
    title: "Tora Tora",
    category: "Amusement Rides",
  },
  {
    src: "/optimized/naav-ride.webp",
    alt: "Swinging Naav ship attraction lit up at a night fairground",
    title: "Naav Ship Ride",
    category: "Amusement Rides",
  },
  {
    src: "/optimized/14.webp",
    alt: "Visitors gathering around the illuminated Mixer Ride at night",
    title: "Evening Mela Crowd",
    category: "Night Lighting",
  },
  {
    src: "/optimized/4.webp",
    alt: "Super Dragon Train fairground setup ready for evening visitors",
    title: "Super Dragon Setup",
    category: "Amusement Rides",
  },
  {
    src: "/optimized/zero-gravity.webp",
    alt: "Zero Gravity attraction illuminated at night",
    title: "Zero Gravity",
    category: "Night Lighting",
  },
  {
    src: "/optimized/mini-train.webp",
    alt: "Children enjoying the illuminated Mini Train at a fairground",
    title: "Kids Mini Train",
    category: "Fairground & Kids",
  },
  {
    src: "/2.jpg",
    alt: "Colourful children's mini car carousel inside a fairground",
    title: "Kids Car Carousel",
    category: "Fairground & Kids",
  },
  {
    src: "/optimized/17.webp",
    alt: "Kids aeroplane ride illuminated for evening family entertainment",
    title: "Kids Aeroplanes",
    category: "Fairground & Kids",
  },
  {
    src: "/optimized/19.webp",
    alt: "Children riding colourful paddle boats in an evening water pool",
    title: "Kids Paddle Boats",
    category: "Fairground & Kids",
  },
];

const filterTabs: GalleryCategory[] = [
  "All",
  "Amusement Rides",
  "Night Lighting",
  "Fairground & Kids",
];

const categoryLabels: Record<GalleryCategory, string> = {
  All: "सभी",
  "Amusement Rides": "झूले",
  "Night Lighting": "रात की रोशनी",
  "Fairground & Kids": "मेला और बच्चे",
};

export function PhotoGallery() {
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] =
    useState<GalleryCategory>("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems =
    selectedCategory === "All"
      ? galleryItems
      : galleryItems.filter((item) => item.category === selectedCategory);

  const activeLightboxItem =
    lightboxIndex !== null ? visibleItems[lightboxIndex] ?? null : null;

  const handlePrev = useCallback(() => {
    setLightboxIndex((curr) =>
      curr === null
        ? null
        : (curr - 1 + visibleItems.length) % visibleItems.length
    );
  }, [visibleItems.length]);

  const handleNext = useCallback(() => {
    setLightboxIndex((curr) =>
      curr === null ? null : (curr + 1) % visibleItems.length
    );
  }, [visibleItems.length]);

  useEffect(() => {
    setLightboxIndex(null);
  }, [selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, handlePrev, handleNext]);

  return (
    <section
      id="gallery"
      className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06] bg-gradient-to-b from-[#0B061C] via-[#12072E] to-[#0B061C] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header & Category Tabs */}
        <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <Eyebrow>{t("Photo Gallery", "फ़ोटो गैलरी")}</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.5rem)] uppercase leading-[1.03] tracking-wide text-white">
              {t("Moments Under The", "मेले की रोशनी में")}{" "}
              <span className="text-accent-yellow">
                {t("Carnival Lights", "यादगार पल")}
              </span>
            </h2>
            <p className="mt-3 font-body text-sm leading-relaxed text-white/70">
              {t(
                "Authentic photographs from our travelling fairgrounds, illuminated night attractions, and family entertainment zones.",
                "हमारे मेलों, रोशन झूलों और पारिवारिक मनोरंजन की असली तस्वीरें।"
              )}
            </p>
          </motion.div>

          <div
            role="tablist"
            aria-label="Filter gallery photos"
            className="flex flex-wrap gap-2"
          >
            {filterTabs.map((tab) => {
              const active = selectedCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(tab)}
                  className={cn(
                    "rounded-full px-4 py-2 font-body text-xs font-medium tracking-wide transition-all",
                    active
                      ? "bg-accent-yellow font-semibold text-[#0B061C]"
                      : "border border-white/15 bg-white/[0.03] text-white/75 hover:border-accent-yellow/50 hover:text-white"
                  )}
                >
                  {t(tab, categoryLabels[tab])}
                </button>
              );
            })}
          </div>
        </div>

        {/* Consistent 4:3 Responsive Grid */}
        <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleItems.map((item, idx) => (
            <button
              key={item.src}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-[#070512] text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-accent-yellow/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow"
              aria-label={`View ${item.title} photo`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                loading="lazy"
                quality={78}
                sizes="(min-width: 1024px) 24vw, (min-width: 640px) 48vw, 100vw"
                className="object-cover brightness-[1.06] contrast-[1.03] transition-transform duration-500 ease-out group-hover:scale-105"
              />
              <div
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#070512]/90 via-[#070512]/35 to-transparent transition-opacity duration-300"
              />
              <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2">
                <div>
                  <span className="block font-body text-[10px] font-medium uppercase tracking-[0.15em] text-accent-yellow">
                    {t(item.category, categoryLabels[item.category])}
                  </span>
                  <span className="mt-0.5 block font-display text-lg tracking-wide text-white">
                    {item.title}
                  </span>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal with Prev/Next Navigation */}
      <AnimatePresence>
        {activeLightboxItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxItem.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#0B061C] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close image preview"
                className="absolute top-3.5 right-3.5 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition hover:border-accent-yellow hover:text-accent-yellow"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative aspect-[16/10] w-full bg-black">
                <Image
                  src={activeLightboxItem.src}
                  alt={activeLightboxItem.alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />

                {visibleItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-3 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition hover:border-accent-yellow hover:text-accent-yellow"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-3 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition hover:border-accent-yellow hover:text-accent-yellow"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-6 py-4">
                <div>
                  <h3 className="font-display text-2xl tracking-wide text-white">
                    {activeLightboxItem.title}
                  </h3>
                  <p className="font-body text-xs text-white/65">
                    {activeLightboxItem.alt}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-body text-xs text-white/50">
                    {(lightboxIndex ?? 0) + 1} / {visibleItems.length}
                  </span>
                  <span className="rounded-full border border-accent-yellow/30 bg-accent-yellow/10 px-3 py-1 font-body text-[11px] font-medium text-accent-yellow">
                    {t(activeLightboxItem.category, categoryLabels[activeLightboxItem.category])}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
