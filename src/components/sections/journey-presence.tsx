"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { MapPin, Compass, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Eyebrow } from "@/components/shared/eyebrow";
import { cn } from "@/lib/utils";

type StateKey = "rajasthan" | "uttar-pradesh" | "madhya-pradesh";

type StatePresence = {
  key: StateKey;
  name: string;
  region: string;
  summary: string;
  focus: string;
  pinX: number;
  pinY: number;
  regionPath: string;
};

const statesData: StatePresence[] = [
  {
    key: "rajasthan",
    name: "Rajasthan",
    region: "Western & Cultural Heartland",
    summary:
      "Partnering with seasonal melas, heritage fairs, and vibrant community celebrations across Rajasthan with complete carnival ride setups.",
    focus: "Seasonal Melas · Heritage Fairs · Family Carnivals",
    pinX: 118,
    pinY: 162,
    regionPath:
      "M72,140 L108,118 L142,135 L154,166 L138,200 L96,204 L68,178 Z",
  },
  {
    key: "uttar-pradesh",
    name: "Uttar Pradesh",
    region: "Northern Festive Belt",
    summary:
      "Delivering signature thrill and family rides to bustling exhibitions, festive fairs, and public gatherings throughout Uttar Pradesh.",
    focus: "Public Exhibitions · Festive Fairs · Community Events",
    pinX: 192,
    pinY: 150,
    regionPath:
      "M148,118 L184,116 L224,136 L236,162 L212,176 L168,170 L152,150 Z",
  },
  {
    key: "madhya-pradesh",
    name: "Madhya Pradesh",
    region: "Central India Hub",
    summary:
      "Extending our travelling amusement infrastructure into Madhya Pradesh for regional fairs, cultural melas, and organized public events.",
    focus: "Regional Melas · Cultural Gatherings · Travelling Setups",
    pinX: 164,
    pinY: 205,
    regionPath:
      "M120,188 L156,174 L208,178 L216,208 L184,226 L136,222 L114,208 Z",
  },
];

export function JourneyPresence() {
  const [selectedState, setSelectedState] = useState<StateKey>("rajasthan");
  const active =
    statesData.find((s) => s.key === selectedState) ?? statesData[0];

  const scrollToContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById("contact");
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="events"
      className="relative isolate scroll-mt-20 overflow-hidden bg-gradient-to-b from-[#0B061C] via-[#130833] to-[#0B061C] py-20 sm:py-28 lg:py-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-1/3 -z-10 h-80 w-80 rounded-full bg-[#3A168B]/20 blur-[120px]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Narrative & State Selector */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.6 }}
            >
              <Eyebrow>Our Journey &amp; Presence</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] uppercase leading-[1.02] tracking-wide text-white">
                Travelling Across{" "}
                <span className="text-accent-yellow">North &amp; Central India</span>
              </h2>
              <p className="mt-4 font-body text-sm leading-relaxed text-white/75 sm:text-base">
                As a dedicated travelling amusement operator, we transport, assemble, and run complete fairground setups wherever celebrations gather — maintaining active regional presence across three core states.
              </p>
            </motion.div>

            {/* Interactive State Cards */}
            <div className="mt-8 space-y-3.5">
              {statesData.map((state) => {
                const isSelected = state.key === selectedState;
                return (
                  <button
                    key={state.key}
                    type="button"
                    onClick={() => setSelectedState(state.key)}
                    className={cn(
                      "w-full rounded-xl border p-5 text-left transition-all duration-300",
                      isSelected
                        ? "border-accent-yellow/60 bg-accent-yellow/[0.08] shadow-[0_12px_30px_-15px_rgba(238,167,39,0.35)]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                            isSelected
                              ? "border-accent-yellow bg-accent-yellow text-[#0B061C]"
                              : "border-white/15 bg-white/5 text-accent-yellow"
                          )}
                        >
                          <MapPin className="h-4 w-4" />
                        </span>
                        <div>
                          <h3 className="font-display text-2xl tracking-wide text-white">
                            {state.name}
                          </h3>
                          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-white/55">
                            {state.region}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "h-2.5 w-2.5 rounded-full transition-colors",
                          isSelected ? "bg-accent-yellow" : "bg-white/20"
                        )}
                      />
                    </div>

                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25 }}
                        className="mt-3.5 border-t border-white/10 pt-3.5"
                      >
                        <p className="font-body text-xs leading-relaxed text-white/80 sm:text-sm">
                          {state.summary}
                        </p>
                        <p className="mt-2 font-body text-[11px] font-medium uppercase tracking-[0.14em] text-accent-yellow">
                          {state.focus}
                        </p>
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-8">
              <Link
                href="/#contact"
                onClick={scrollToContact}
                className="group inline-flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-[0.16em] text-accent-yellow transition hover:text-[#F5C451]"
              >
                <Compass className="h-4 w-4" />
                <span>Invite Naaz Amusement To Your City</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Right Column: Stylized India Map Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080414]/90 p-6 sm:p-8 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <span className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-yellow">
                    Operational Footprint
                  </span>
                  <h3 className="mt-1 font-display text-xl tracking-wide text-white">
                    India Travelling Corridor
                  </h3>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-accent-yellow/30 bg-accent-yellow/10 px-3 py-1 font-body text-[11px] font-medium text-accent-yellow">
                  {active.name}
                </span>
              </div>

              {/* Stylized Vector Map of India */}
              <div className="relative mx-auto mt-6 aspect-[4/4.3] w-full max-w-[420px]">
                <svg
                  viewBox="0 0 360 400"
                  className="h-full w-full"
                  role="img"
                  aria-label="Stylized map of India highlighting Rajasthan, Uttar Pradesh, and Madhya Pradesh"
                >
                  <defs>
                    <radialGradient id="indiaMapGlow" cx="45%" cy="42%" r="50%">
                      <stop offset="0%" stopColor="#EEA727" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#12072E" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Subtle coordinate grid */}
                  <g stroke="rgba(255,255,255,0.04)" strokeWidth="1">
                    <line x1="0" y1="100" x2="360" y2="100" />
                    <line x1="0" y1="200" x2="360" y2="200" />
                    <line x1="0" y1="300" x2="360" y2="300" />
                    <line x1="120" y1="0" x2="120" y2="400" />
                    <line x1="240" y1="0" x2="240" y2="400" />
                  </g>

                  <circle cx="165" cy="175" r="120" fill="url(#indiaMapGlow)" />

                  {/* Stylized India Silhouette */}
                  <path
                    d="M150,24 L176,34 L182,58 L170,74 L190,92 L208,118 L244,132 L274,142 L292,126 L318,136 L332,158 L314,182 L300,196 L282,188 L268,204 L244,218 L228,246 L204,274 L180,308 L164,344 L152,374 L138,354 L124,316 L112,276 L98,242 L74,224 L56,204 L74,188 L60,164 L82,140 L108,116 L124,94 L122,64 L136,42 Z"
                    fill="#140938"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />

                  {/* Highlighted State Zones */}
                  {statesData.map((state) => {
                    const isSelected = state.key === selectedState;
                    return (
                      <path
                        key={state.key}
                        d={state.regionPath}
                        onClick={() => setSelectedState(state.key)}
                        className="cursor-pointer transition-all duration-300"
                        fill={
                          isSelected
                            ? "rgba(238, 167, 39, 0.34)"
                            : "rgba(238, 167, 39, 0.14)"
                        }
                        stroke={
                          isSelected
                            ? "#EEA727"
                            : "rgba(238, 167, 39, 0.45)"
                        }
                        strokeWidth={isSelected ? "2" : "1"}
                      />
                    );
                  })}

                  {/* Connecting Travelling Arcs */}
                  <path
                    d="M118,162 Q155,134 192,150"
                    fill="none"
                    stroke="#EEA727"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M118,162 Q136,192 164,205"
                    fill="none"
                    stroke="#EEA727"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M192,150 Q186,182 164,205"
                    fill="none"
                    stroke="#EEA727"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />

                  {/* Interactive State Pins & Labels */}
                  {statesData.map((state) => {
                    const isSelected = state.key === selectedState;
                    return (
                      <g
                        key={`pin-${state.key}`}
                        onClick={() => setSelectedState(state.key)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle
                            cx={state.pinX}
                            cy={state.pinY}
                            r="15"
                            fill="rgba(238, 167, 39, 0.22)"
                          />
                        )}
                        <circle
                          cx={state.pinX}
                          cy={state.pinY}
                          r={isSelected ? "6" : "4.5"}
                          fill={isSelected ? "#EEA727" : "#FFFFFF"}
                          stroke="#080414"
                          strokeWidth="2"
                        />
                        <text
                          x={state.pinX}
                          y={state.pinY - 11}
                          textAnchor="middle"
                          fill={isSelected ? "#F5C451" : "rgba(255,255,255,0.8)"}
                          fontSize="10"
                          fontWeight={isSelected ? "700" : "500"}
                          style={{ fontFamily: "var(--font-body), sans-serif" }}
                        >
                          {state.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-white/60">
                <span>Click any state to inspect regional focus</span>
                <span className="font-medium text-accent-yellow">
                  Rajasthan · Uttar Pradesh · Madhya Pradesh
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
