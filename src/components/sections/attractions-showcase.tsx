"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";

type AttractionCard = {
  name: string;
  category: string;
  description: string;
  image: string;
  alt: string;
  href: string;
};

const featuredAttractions: AttractionCard[] = [
  {
    name: "Break Dance",
    category: "High-Energy Classic",
    description:
      "Fast-paced multi-directional spinning cars framed by vibrant carnival lighting and energetic fairground music.",
    image: "/break-dance.jpg",
    alt: "Illuminated Break Dance carnival ride at night",
    href: "/attractions?thrill=Wild",
  },
  {
    name: "Dragon Train",
    category: "Family Coaster",
    description:
      "A signature glowing dragon coaster winding along a sweeping track — loved by children, youth, and families alike.",
    image: "/dragon-train.jpg",
    alt: "Naaz Amusement Dragon Train ride lit up at night",
    href: "/attractions",
  },
  {
    name: "Giant Wheel",
    category: "Panoramic Landmark",
    description:
      "The unmistakable skyline centrepiece of every mela, lifting guests smoothly above the illuminated carnival grounds.",
    image: "/11.jpeg",
    alt: "Towering Giant Wheel lit against an evening sky",
    href: "/attractions",
  },
  {
    name: "Kids Rides",
    category: "Young Explorers",
    description:
      "Mini trains, colourful aeroplanes, and gentle paddle-boat rides thoughtfully paced for younger visitors.",
    image: "/mini-train.jpg",
    alt: "Colourful Kids Mini Train ride at a night mela",
    href: "/attractions?thrill=Family",
  },
  {
    name: "Other Attractions",
    category: "Thrill & Specialty",
    description:
      "From the swinging Naav and Tora Tora to Zero Gravity and Tower rides — a complete repertoire for every crowd.",
    image: "/naav-ride.jpg",
    alt: "Illuminated Naav swinging ship attraction at night",
    href: "/attractions",
  },
];

export function AttractionsShowcase() {
  return (
    <section
      id="rides"
      className="relative isolate scroll-mt-20 overflow-hidden bg-[#070512] py-20 sm:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <Eyebrow>Our Attractions</Eyebrow>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] uppercase leading-[1.02] tracking-wide text-white">
              Signature Rides For{" "}
              <span className="text-accent-yellow">Every Generation</span>
            </h2>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="max-w-md font-body text-sm leading-relaxed text-white/70"
          >
            Explore the core attractions that define our travelling fairgrounds — combining timeless mela favourites with high-energy thrill rides.
          </motion.p>
        </div>

        {/* 5-Card Editorial Grid (2 large + 3 balanced row on desktop) */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
          {featuredAttractions.map((item, idx) => {
            const isTopRow = idx < 2;
            const isLastOnTablet = idx === featuredAttractions.length - 1;
            return (
              <motion.article
                key={item.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.55, delay: idx * 0.07 }}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11082B]/70 transition-all duration-300 hover:-translate-y-1 hover:border-accent-yellow/40 hover:shadow-[0_20px_50px_-20px_rgba(238,167,39,0.25)] ${
                  isTopRow ? "lg:col-span-3" : "lg:col-span-2"
                } ${isLastOnTablet ? "md:col-span-2 lg:col-span-2" : ""}`}
              >
                {/* Image */}
                <div
                  className={`relative w-full overflow-hidden bg-[#070512] ${
                    isTopRow ? "aspect-[16/10]" : "aspect-[4/3]"
                  }`}
                >
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes={
                      isTopRow
                        ? "(min-width: 1024px) 48vw, 100vw"
                        : "(min-width: 1024px) 32vw, (min-width: 768px) 48vw, 100vw"
                    }
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-[#11082B] via-[#11082B]/20 to-transparent"
                  />
                  <span className="absolute top-4 left-4 rounded-full border border-white/15 bg-[#070512]/75 px-3 py-1 font-body text-[10px] font-medium uppercase tracking-[0.16em] text-accent-yellow backdrop-blur-md">
                    {item.category}
                  </span>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="font-display text-2xl tracking-wide text-white transition-colors group-hover:text-accent-yellow sm:text-[1.75rem]">
                      {item.name}
                    </h3>
                    <p className="mt-2.5 font-body text-xs leading-relaxed text-white/70 sm:text-sm">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-white/10 pt-4">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-[0.15em] text-accent-yellow transition-colors hover:text-[#F5C451]"
                    >
                      <span>Explore More</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Full Catalogue Link */}
        <div className="mt-12 flex justify-center">
          <Link
            href="/attractions"
            className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.04] px-7 py-3.5 font-body text-xs font-semibold uppercase tracking-[0.16em] text-white transition-all duration-300 hover:border-accent-yellow hover:bg-accent-yellow hover:text-[#0B061C]"
          >
            <span>View All Rides &amp; Attractions</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
