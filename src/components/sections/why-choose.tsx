"use client";

import { motion } from "motion/react";
import { Award, FerrisWheel, Users, Wrench } from "lucide-react";
import { Eyebrow } from "@/components/shared/eyebrow";

const highlights = [
  {
    num: "01",
    icon: Award,
    title: "Generations of Experience",
    description:
      "Multi-generational family expertise carrying forward decades of practical fairground and carnival stewardship.",
  },
  {
    num: "02",
    icon: FerrisWheel,
    title: "Diverse Ride Collection",
    description:
      "From high-energy Break Dance and Giant Wheels to Dragon Trains and gentle children's rides suited for every crowd.",
  },
  {
    num: "03",
    icon: Users,
    title: "Family Entertainment",
    description:
      "Every fairground setup is curated so kids, youth, parents, and elders can celebrate and enjoy rides side by side.",
  },
  {
    num: "04",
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
      className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06] bg-[#070512] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-2xl text-center"
        >
          <Eyebrow className="justify-center">Why Choose Us</Eyebrow>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.5rem)] uppercase leading-[1.03] tracking-wide text-white">
            Why Partner With{" "}
            <span className="text-accent-yellow">Naaz Amusement?</span>
          </h2>
          <p className="mt-3.5 font-body text-sm leading-relaxed text-white/70 sm:text-base">
            Reliable travelling carnival operations built around experience, balanced attractions, and dedicated on-ground stewardship.
          </p>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="group relative flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-b from-[#130833]/85 to-[#0B061C] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent-yellow/45 hover:shadow-[0_16px_36px_-20px_rgba(238,167,39,0.28)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-yellow/30 bg-accent-yellow/10 text-accent-yellow transition-colors duration-300 group-hover:bg-accent-yellow group-hover:text-[#0B061C]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-2xl tracking-wider text-white/20 transition-colors group-hover:text-accent-yellow/55">
                      {item.num}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-2xl tracking-wide text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 font-body text-xs leading-relaxed text-white/70 sm:text-sm">
                    {item.description}
                  </p>
                </div>

                <div
                  aria-hidden
                  className="mt-5 h-px w-10 bg-accent-yellow/35 transition-all duration-300 group-hover:w-full group-hover:bg-accent-yellow/60"
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
