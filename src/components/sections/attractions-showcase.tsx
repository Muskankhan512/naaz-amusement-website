"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ArrowUpRight, Handshake, X } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";

type AttractionCard = {
  name: string;
  category: string;
  description: string;
  fullOverview: string;
  audience: string;
  image: string;
  alt: string;
  catalogueHref: string;
};

const featuredAttractions: AttractionCard[] = [
  {
    name: "Break Dance",
    category: "High-Energy Classic",
    description:
      "Spinning fairground cars rotating smoothly across an illuminated circular platform with music and vibrant carnival lighting.",
    fullOverview:
      "A perennial crowd magnet at Indian melas, Break Dance pairs rotating passenger cars with a tilted spinning turntable, dramatic evening LED arches, and upbeat carnival energy for youth and thrill seekers.",
    audience: "Youth & Thrill Seekers",
    image: "/break-dance.jpg",
    alt: "Illuminated Break Dance carnival ride at night",
    catalogueHref: "/attractions?thrill=Wild",
  },
  {
    name: "Dragon Train",
    category: "Family Coaster",
    description:
      "A signature dragon-themed train winding along an elevated circular track under bright canopy lights.",
    fullOverview:
      "Featuring an unmistakable carved dragon head and multi-coach seating beneath an illuminated canopy, Dragon Train delivers a gentle coaster rhythm designed so children and families can ride comfortably together.",
    audience: "Families & Kids",
    image: "/dragon-train.jpg",
    alt: "Naaz Amusement Dragon Train ride lit up at night",
    catalogueHref: "/attractions",
  },
  {
    name: "Giant Wheel",
    category: "Panoramic Landmark",
    description:
      "Towering illuminated Ferris wheel lifting cabins smoothly above the fairground for sweeping night views.",
    fullOverview:
      "Standing tall as the visual anchor of every carnival ground, our Giant Wheel features spacious multi-seat gondolas and colourful spoke lighting visible from across the mela.",
    audience: "All Ages & Families",
    image: "/11.jpeg",
    alt: "Towering Giant Wheel lit against an evening sky",
    catalogueHref: "/attractions",
  },
  {
    name: "Kids Rides",
    category: "Young Explorers",
    description:
      "Mini trains, colourful aeroplanes, car carousels, and shallow paddle-boat pools paced specifically for younger guests.",
    fullOverview:
      "Our dedicated children's zone brings together classic Mini Trains, Kids Aeroplane spinners, Mini Car Carousels, and supervised shallow paddle-boat pools so young visitors enjoy gentle, memorable rides.",
    audience: "Children & Young Families",
    image: "/mini-train.jpg",
    alt: "Colourful Kids Mini Train ride at a night mela",
    catalogueHref: "/attractions?thrill=Family",
  },
  {
    name: "Other Attractions",
    category: "Thrill & Fairground Classics",
    description:
      "Swinging Naav ships, Tora Tora, Zero Gravity, and Tower rides rounding out a versatile carnival lineup.",
    fullOverview:
      "From the high-swinging Naav pirate ship and fast-tilting Tora Tora to illuminated Zero Gravity and Tower attractions, our full inventory scales to fit local community fairs as well as large regional melas.",
    audience: "Teens, Adults & Mixed Crowds",
    image: "/naav-ride.jpg",
    alt: "Illuminated Naav swinging ship attraction at night",
    catalogueHref: "/attractions",
  },
];

export function AttractionsShowcase() {
  const [selectedAttraction, setSelectedAttraction] =
    useState<AttractionCard | null>(null);

  useEffect(() => {
    if (!selectedAttraction) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedAttraction(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedAttraction]);

  const handleEnquireClick = () => {
    setSelectedAttraction(null);
    const contactEl = document.getElementById("contact");
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="rides"
      className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06] bg-[#070512] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <Eyebrow>Our Attractions</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.5rem)] uppercase leading-[1.03] tracking-wide text-white">
              Signature Rides For{" "}
              <span className="text-accent-yellow">Every Generation</span>
            </h2>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="max-w-md font-body text-sm leading-relaxed text-white/70"
          >
            Explore the core attractions that define our travelling fairgrounds — combining timeless mela favourites with high-energy thrill rides.
          </motion.p>
        </div>

        {/* 5-Card Editorial Grid */}
        <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6">
          {featuredAttractions.map((item, idx) => {
            const isTopRow = idx < 2;
            const isLastOnTablet = idx === featuredAttractions.length - 1;
            return (
              <motion.article
                key={item.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: idx * 0.06 }}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11082B]/80 transition-all duration-300 hover:-translate-y-1 hover:border-accent-yellow/45 hover:shadow-[0_18px_40px_-20px_rgba(238,167,39,0.28)] ${
                  isTopRow ? "lg:col-span-3" : "lg:col-span-2"
                } ${isLastOnTablet ? "md:col-span-2 lg:col-span-2" : ""}`}
              >
                {/* Brightened Image with Controlled Bottom Scrim */}
                <div
                  className={`relative w-full overflow-hidden bg-[#070512] ${
                    isTopRow ? "aspect-[16/10]" : "aspect-[4/3]"
                  }`}
                >
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    loading="lazy"
                    sizes={
                      isTopRow
                        ? "(min-width: 1024px) 48vw, 100vw"
                        : "(min-width: 1024px) 32vw, (min-width: 768px) 48vw, 100vw"
                    }
                    className="object-cover brightness-[1.1] contrast-[1.04] transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#11082B] via-[#11082B]/35 to-transparent"
                  />
                  <span className="absolute top-3.5 left-3.5 rounded-full border border-white/20 bg-[#070512]/80 px-3 py-1 font-body text-[10px] font-medium uppercase tracking-[0.15em] text-accent-yellow backdrop-blur-md">
                    {item.category}
                  </span>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <h3 className="font-display text-2xl tracking-wide text-white transition-colors group-hover:text-accent-yellow sm:text-[1.7rem]">
                      {item.name}
                    </h3>
                    <p className="mt-2 font-body text-xs leading-relaxed text-white/75 sm:text-sm">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedAttraction(item)}
                      className="inline-flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-[0.15em] text-accent-yellow transition-colors hover:text-[#F5C451]"
                    >
                      <span>Explore More</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                    <span className="font-body text-[11px] text-white/50">
                      {item.audience}
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Full Catalogue Link */}
        <div className="mt-9 flex justify-center">
          <Link
            href="/attractions"
            className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.04] px-7 py-3 font-body text-xs font-semibold uppercase tracking-[0.16em] text-white transition-all duration-300 hover:border-accent-yellow hover:bg-accent-yellow hover:text-[#0B061C]"
          >
            <span>View Full Ride Catalogue</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* Attraction Preview Modal */}
      <AnimatePresence>
        {selectedAttraction && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={selectedAttraction.name}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedAttraction(null)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#100729] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedAttraction(null)}
                aria-label="Close attraction details"
                className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition hover:border-accent-yellow hover:text-accent-yellow"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative aspect-[16/10] w-full bg-[#070512]">
                <Image
                  src={selectedAttraction.image}
                  alt={selectedAttraction.alt}
                  fill
                  sizes="(min-width: 768px) 672px, 100vw"
                  className="object-cover brightness-[1.08]"
                />
                <div
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#100729] to-transparent"
                />
              </div>

              <div className="p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-accent-yellow/35 bg-accent-yellow/10 px-3 py-1 font-body text-[11px] font-medium uppercase tracking-wider text-accent-yellow">
                    {selectedAttraction.category}
                  </span>
                  <span className="font-body text-xs text-white/60">
                    {selectedAttraction.audience}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-3xl tracking-wide text-white">
                  {selectedAttraction.name}
                </h3>
                <p className="mt-2.5 font-body text-sm leading-relaxed text-white/75">
                  {selectedAttraction.fullOverview}
                </p>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={handleEnquireClick}
                    className="inline-flex items-center gap-2 rounded-full bg-accent-yellow px-6 py-2.5 font-body text-xs font-semibold uppercase tracking-[0.14em] text-[#0B061C] transition hover:bg-[#F5BA47]"
                  >
                    <Handshake className="h-4 w-4" />
                    <span>Enquire for Your Event</span>
                  </button>
                  <Link
                    href={selectedAttraction.catalogueHref}
                    onClick={() => setSelectedAttraction(null)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-2.5 font-body text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:border-accent-yellow hover:text-accent-yellow"
                  >
                    <span>Open Ride Catalogue</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
