"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Compass, Crown, History, Sparkles } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";

const pillars = [
  {
    icon: Compass,
    title: "Our Journey",
    description:
      "Born as a travelling fairground venture, Naaz Amusement has grown alongside regional melas and city celebrations across Northern and Central India.",
  },
  {
    icon: Crown,
    title: "Our Legacy",
    description:
      "A multi-generational family enterprise stewarded with pride since 1986 — carrying forward traditional carnival spirit for today's families.",
  },
  {
    icon: History,
    title: "Our Experience",
    description:
      "Decades of hands-on mastery in transporting, assembling, and operating mechanical rides across diverse fairgrounds and festive seasons.",
  },
  {
    icon: Sparkles,
    title: "Our Mission",
    description:
      "To create welcoming, joyful spaces where children, parents, and elders gather under carnival lights and leave with lasting memories.",
  },
];

export function AboutNaaz() {
  return (
    <section
      id="about"
      className="relative isolate scroll-mt-20 overflow-hidden bg-gradient-to-b from-[#0B061C] via-[#12072E] to-[#0B061C] py-20 sm:py-28 lg:py-32"
    >
      {/* Subtle purple ambient backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-0 -z-10 h-96 w-96 rounded-full bg-[#3A168B]/20 blur-[120px]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Visual Composition */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#070512] shadow-2xl">
                <Image
                  src="/11.jpeg"
                  alt="Giant Wheel illuminated against the twilight sky at a Naaz Amusement fairground"
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover object-center"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-[#070512]/80 via-transparent to-transparent"
                />
              </div>

              {/* Secondary inset image featuring Naaz Amusement ride */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-8 sm:-right-6 sm:w-[62%] overflow-hidden rounded-xl border border-accent-yellow/30 bg-[#070512] shadow-2xl">
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src="/dragon-train.jpg"
                    alt="Naaz Amusement illuminated Dragon Train ride"
                    fill
                    sizes="(min-width: 1024px) 25vw, 90vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Editorial Content + 4 Highlights */}
          <div className="lg:col-span-7 lg:pl-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.6 }}
            >
              <Eyebrow>About Naaz Amusement</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] uppercase leading-[1.02] tracking-wide text-white">
                A Multi-Generational{" "}
                <span className="text-accent-yellow">Family Legacy</span>
              </h2>
              <p className="mt-5 font-body text-sm leading-relaxed text-white/75 sm:text-base">
                Naaz Amusement is a family-run travelling amusement enterprise rooted in tradition since 1986. Passed across generations, our commitment has remained constant: turning open grounds into vibrant fairgrounds filled with laughter, light, and shared family entertainment.
              </p>
            </motion.div>

            {/* 4 Pillars Grid */}
            <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {pillars.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.5, delay: idx * 0.08 }}
                    className="group rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-colors duration-300 hover:border-accent-yellow/40 hover:bg-white/[0.05]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent-yellow/25 bg-accent-yellow/10 text-accent-yellow">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="font-display text-xl tracking-wide text-white">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-3 font-body text-xs leading-relaxed text-white/70 sm:text-[13px]">
                      {item.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="mt-8"
            >
              <Link
                href="/about"
                className="group inline-flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-[0.16em] text-accent-yellow transition hover:text-[#F5C451]"
              >
                <span>Read Our Full Story</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
