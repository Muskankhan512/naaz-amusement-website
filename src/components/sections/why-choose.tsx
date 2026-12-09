"use client";

import { motion } from "motion/react";
import { Award, FerrisWheel, Users, Wrench } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";

const highlights = [
  {
    icon: Award,
    title: "Generations of Experience",
    description:
      "Operating since 1986, our family carries decades of practical fairground knowledge passed down across generations.",
  },
  {
    icon: FerrisWheel,
    title: "Diverse Ride Collection",
    description:
      "From high-energy Break Dance and Giant Wheels to Dragon Trains and gentle children's rides suited for every crowd.",
  },
  {
    icon: Users,
    title: "Family Entertainment",
    description:
      "Every fairground setup is curated so kids, youth, parents, and elders can celebrate and enjoy rides side by side.",
  },
  {
    icon: Wrench,
    title: "Professional Operations",
    description:
      "Dedicated travelling crews manage transport, structured setup, regular mechanical checks, and attentive ride supervision.",
  },
];

export function WhyChoose() {
  return (
    <section
      id="why-choose"
      className="relative isolate scroll-mt-20 overflow-hidden bg-[#070512] py-20 sm:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <Eyebrow className="justify-center">Why Choose Us</Eyebrow>
          <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] uppercase leading-[1.02] tracking-wide text-white">
            Why Partner With{" "}
            <span className="text-accent-yellow">Naaz Amusement?</span>
          </h2>
          <p className="mt-4 font-body text-sm leading-relaxed text-white/70 sm:text-base">
            Reliable travelling carnival operations built around experience, balanced attractions, and dedicated on-ground stewardship.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="group relative flex flex-col rounded-2xl border border-white/10 bg-gradient-to-b from-[#130833]/80 to-[#0B061C] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-accent-yellow/40"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent-yellow/30 bg-accent-yellow/10 text-accent-yellow transition-colors duration-300 group-hover:bg-accent-yellow group-hover:text-[#0B061C]">
                  <Icon className="h-5 w-5" />
                </div>

                <h3 className="mt-6 font-display text-2xl tracking-wide text-white">
                  {item.title}
                </h3>
                <p className="mt-3 font-body text-xs leading-relaxed text-white/70 sm:text-sm">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
