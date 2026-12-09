"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Expand, X } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";
import { cn } from "@/lib/utils";

type GalleryCategory = "All" | "Amusement Rides" | "Night Lighting" | "Fairground & Kids";

type GalleryItem = {
  src: string;
  alt: string;
  title: string;
  category: Exclude<GalleryCategory, "All">;
  spanClass: string;
};

const galleryItems: GalleryItem[] = [
  {
    src: "/hero-mela-v3.png",
    alt: "Illuminated Giant Wheel and busy fairground crowd at night",
    title: "Carnival Atmosphere at Night",
    category: "Night Lighting",
    spanClass: "md:col-span-2 md:row-span-2 aspect-[16/11] md:aspect-auto md:min-h-[360px]",
  },
  {
    src: "/dragon-train.jpg",
    alt: "Naaz Amusement Dragon Train illuminated under night lights",
    title: "Dragon Train",
    category: "Amusement Rides",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/11.jpeg",
    alt: "Giant Wheel towering against an evening sky",
    title: "Giant Wheel Skyline",
    category: "Night Lighting",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/break-dance.jpg",
    alt: "Break Dance ride glowing with multi-coloured carnival lights",
    title: "Break Dance Lights",
    category: "Night Lighting",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/13.jpeg",
    alt: "Tora Tora ride spinning with visitors at night",
    title: "Tora Tora",
    category: "Amusement Rides",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/naav-ride.jpg",
    alt: "Swinging Naav ship attraction lit up at a night fairground",
    title: "Naav Swinging Ride",
    category: "Amusement Rides",
    spanClass: "md:col-span-2 aspect-[16/9]",
  },
  {
    src: "/mini-train.jpg",
    alt: "Children enjoying the illuminated Mini Train at a fairground",
    title: "Kids Mini Train",
    category: "Fairground & Kids",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/14.jpeg",
    alt: "Visitors gathering around the illuminated Mixer Ride",
    title: "Fairground Evenings",
    category: "Fairground & Kids",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/zero-gravity.jpg",
    alt: "Zero Gravity attraction illuminated at night",
    title: "Zero Gravity",
    category: "Night Lighting",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/17.jpeg",
    alt: "Kids aeroplane ride illuminated for evening family entertainment",
    title: "Kids Aeroplane Ride",
    category: "Fairground & Kids",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/19.jpeg",
    alt: "Children riding colourful paddle boats in an evening water pool",
    title: "Kids Paddle Boats",
    category: "Fairground & Kids",
    spanClass: "aspect-[4/3]",
  },
  {
    src: "/tsunami.jpg",
    alt: "Tsunami thrill ride glowing under night fairground lights",
    title: "Tsunami Thrill Ride",
    category: "Amusement Rides",
    spanClass: "aspect-[4/3]",
  },
];

const filterTabs: GalleryCategory[] = [
  "All",
  "Amusement Rides",
  "Night Lighting",
  "Fairground & Kids",
];

export function PhotoGallery() {
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>("All");
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const visibleItems =
    selectedCategory === "All"
      ? galleryItems
      : galleryItems.filter((item) => item.category === selectedCategory);

  useEffect(() => {
    if (!lightboxItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxItem(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxItem]);

  return (
    <section
      id="gallery"
      className="relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-[#0B061C] via-[#12072E] to-[#0B061C] py-20 sm:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header & Category Tabs */}
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <Eyebrow>Photo Gallery</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] uppercase leading-[1.02] tracking-wide text-white">
              Moments Under The{" "}
              <span className="text-accent-yellow">Carnival Lights</span>
            </h2>
            <p className="mt-3 font-body text-sm leading-relaxed text-white/70">
              Real fairground scenes showcasing our rides, illuminated setups, and lively evening celebrations.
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
                      ? "bg-accent-yellow text-[#0B061C] font-semibold"
                      : "border border-white/15 bg-white/[0.03] text-white/75 hover:border-accent-yellow/50 hover:text-white"
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modern Responsive Grid */}
        <motion.div
          layout
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4"
        >
          {visibleItems.map((item) => (
            <motion.button
              key={item.src + item.title}
              type="button"
              layout
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45 }}
              onClick={() => setLightboxItem(item)}
              className={cn(
                "group relative overflow-hidden rounded-xl border border-white/10 bg-[#070512] text-left transition-all duration-300 hover:border-accent-yellow/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-yellow",
                selectedCategory === "All" ? item.spanClass : "aspect-[4/3]"
              )}
              aria-label={`View ${item.title} photo`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-[#070512]/90 via-[#070512]/15 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95"
              />
              <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2">
                <div>
                  <span className="block font-body text-[10px] font-medium uppercase tracking-[0.16em] text-accent-yellow">
                    {item.category}
                  </span>
                  <span className="mt-0.5 block font-display text-lg tracking-wide text-white">
                    {item.title}
                  </span>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#0B061C] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close image preview"
                className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition hover:border-accent-yellow hover:text-accent-yellow"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative aspect-[16/10] w-full bg-black">
                <Image
                  src={lightboxItem.src}
                  alt={lightboxItem.alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-6 py-4">
                <div>
                  <h3 className="font-display text-2xl tracking-wide text-white">
                    {lightboxItem.title}
                  </h3>
                  <p className="font-body text-xs text-white/65">
                    {lightboxItem.alt}
                  </p>
                </div>
                <span className="rounded-full border border-accent-yellow/30 bg-accent-yellow/10 px-3 py-1 font-body text-[11px] font-medium text-accent-yellow">
                  {lightboxItem.category}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
