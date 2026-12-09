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
      "A multi-generational family enterprise stewarded with pride — carrying forward traditional carnival spirit for today's families.",
  },
  {
    icon: History,
    title: "Our Experience",
    description:
      "Years of hands-on mastery in transporting, assembling, and operating mechanical rides across varied fairgrounds and festive seasons.",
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
      className="relative isolate scroll-mt-20 overflow-hidden bg-gradient-to-b from-[#0B061C] via-[#12072E] to-[#0B061C] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Balanced Two-Image Editorial Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="grid grid-cols-2 gap-3.5">
              <div className="col-span-2 relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-[#070512] shadow-xl">
                <Image
                  src="/dragon-train.jpg"
                  alt="Naaz Amusement illuminated Dragon Train attraction at a night fairground"
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover object-center brightness-[1.06]"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-[#070512]/70 via-transparent to-transparent"
                />
                <span className="absolute bottom-3 left-3.5 rounded-full border border-white/15 bg-[#070512]/80 px-3 py-1 font-body text-[10px] font-medium uppercase tracking-[0.14em] text-accent-yellow backdrop-blur-sm">
                  Family Travelling Carnival
                </span>
              </div>

              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-[#070512] shadow-lg">
                <Image
                  src="/11.jpeg"
                  alt="Giant Wheel lit against the evening sky"
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 20vw, 50vw"
                  className="object-cover object-center brightness-[1.05]"
                />
              </div>

              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-[#070512] shadow-lg">
                <Image
                  src="/13.jpeg"
                  alt="Tora Tora ride illuminated for evening visitors"
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 20vw, 50vw"
                  className="object-cover object-center brightness-[1.06]"
                />
              </div>
            </div>
          </motion.div>

          {/* Editorial Content + 4 Highlights */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.55 }}
            >
              <Eyebrow>About Naaz Amusement</Eyebrow>
              <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.5rem)] uppercase leading-[1.03] tracking-wide text-white">
                A Multi-Generational{" "}
                <span className="text-accent-yellow">Family Legacy</span>
              </h2>
              <p className="mt-4 font-body text-sm leading-relaxed text-white/75 sm:text-base">
                Naaz Amusement is a family-run travelling amusement enterprise passed across generations. Our focus has remained steady: turning fairgrounds into welcoming spaces filled with classic rides, bright carnival lights, and shared family entertainment.
              </p>
            </motion.div>

            {/* 4 Pillars Grid */}
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {pillars.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.45, delay: idx * 0.06 }}
                    className="group flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-all duration-300 hover:border-accent-yellow/40 hover:bg-white/[0.05]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent-yellow/25 bg-accent-yellow/10 text-accent-yellow transition-colors group-hover:bg-accent-yellow group-hover:text-[#0B061C]">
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
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="mt-7"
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
