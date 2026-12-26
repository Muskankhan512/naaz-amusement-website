"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { MapPin, Compass, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Eyebrow } from "@/components/shared/eyebrow";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/shared/language-provider";

type StateKey = "rajasthan" | "uttar-pradesh" | "madhya-pradesh" | "delhi";

type StatePresence = {
  key: StateKey;
  name: string;
  hiName: string;
  region: string;
  hiRegion: string;
  summary: string;
  hiSummary: string;
  focus: string;
  hiFocus: string;
  pinX: number;
  pinY: number;
  labelX: number;
  labelY: number;
  regionPath: string;
};

const INDIA_OUTLINE_PATH =
  "M99.3,21.3 L115.2,25.2 L139.6,42.1 L153,55.1 L156.6,74.6 L149.3,85 L153,98 L165.2,101.9 L177.4,112.3 L167.6,127.9 L185.9,139.6 L210.3,147.4 L226.2,155.2 L257.9,159.1 L266.4,150 L271.3,139.6 L275,148.7 L286,155.2 L310.4,153.9 L320.1,140.9 L353.1,122.7 L378.7,137 L355.5,151.3 L351.8,165.6 L342.1,191.6 L326.2,216.3 L315.2,194.2 L305.5,204.6 L303,190.3 L316.5,176 L287.2,176 L275,163 L272.5,176 L273.8,196.8 L266.4,222.8 L251.8,225.4 L239.6,246.2 L218.9,263.1 L194.5,287.8 L167.6,308.6 L170.1,334.6 L165.2,369.7 L157.9,384 L135.9,398.3 L123.7,387.9 L115.2,358 L101.7,328.1 L90.8,302.1 L78.6,257.9 L77.3,230.6 L71.2,220.2 L55.4,234.5 L32.2,215 L27.3,200.7 L24.9,189 L55.4,186.4 L51.7,173.4 L38.3,153.9 L60.3,137 L92,113.6 L100.5,90.2 L104.2,78.5 L92,64.2 L89.5,52.5 L88.3,35.6 Z";

const statesData: StatePresence[] = [
  {
    key: "rajasthan",
    name: "Rajasthan",
    hiName: "राजस्थान",
    region: "Western & Heritage Fairgrounds",
    hiRegion: "पश्चिमी और पारंपरिक मेले",
    summary:
      "Partnering with seasonal melas, heritage fairs, and vibrant community celebrations across Rajasthan with complete carnival ride setups.",
    hiSummary:
      "राजस्थान के मौसमी मेलों, पारंपरिक उत्सवों और सामुदायिक कार्यक्रमों में पूरे झूला सेटअप के साथ सेवा।",
    focus: "Seasonal Melas · Heritage Fairs · Family Carnivals",
    hiFocus: "मौसमी मेले · पारंपरिक उत्सव · पारिवारिक मेले",
    pinX: 90.8,
    pinY: 153.9,
    labelX: 84,
    labelY: 141,
    regionPath:
      "M92,113.6 L100.5,118.8 L113.9,135.7 L127.4,140.9 L137.1,150 L142,156.5 L126.1,165.6 L131,177.3 L124.9,190.3 L103,183.8 L98.1,202 L83.4,191.6 L67.6,183.8 L51.7,173.4 L38.3,153.9 L60.3,137 L78.6,124 Z",
  },
  {
    key: "uttar-pradesh",
    name: "Uttar Pradesh",
    hiName: "उत्तर प्रदेश",
    region: "Northern Festive Belt",
    hiRegion: "उत्तरी उत्सव क्षेत्र",
    summary:
      "Delivering signature thrill and family rides to public exhibitions, festive fairs, and community gatherings throughout Uttar Pradesh.",
    hiSummary:
      "उत्तर प्रदेश में सार्वजनिक प्रदर्शनियों, त्योहारों के मेलों और सामुदायिक आयोजनों में रोमांचक और पारिवारिक झूले।",
    focus: "Public Exhibitions · Festive Fairs · Community Events",
    hiFocus: "सार्वजनिक प्रदर्शनियाँ · त्योहार मेले · सामुदायिक आयोजन",
    pinX: 177.4,
    pinY: 155.2,
    labelX: 186,
    labelY: 142,
    regionPath:
      "M137.1,108.4 L144.4,121.4 L160.3,127.9 L167.6,130.5 L179.8,134.4 L190.8,142.2 L210.3,147.4 L218.9,153.9 L222.5,169.5 L209.1,176 L205.4,191.6 L190.8,179.9 L172.5,176 L164,174.7 L146.9,189 L149.3,170.8 L142,155.2 L134.7,142.2 L132.2,131.8 L132.2,125.3 L134.7,117.5 Z",
  },
  {
    key: "madhya-pradesh",
    name: "Madhya Pradesh",
    hiName: "मध्य प्रदेश",
    region: "Central India Corridor",
    hiRegion: "मध्य भारत क्षेत्र",
    summary:
      "Extending our travelling amusement setups into Madhya Pradesh for regional fairs, cultural melas, and organized public events.",
    hiSummary:
      "मध्य प्रदेश में क्षेत्रीय मेलों, सांस्कृतिक उत्सवों और सार्वजनिक कार्यक्रमों के लिए हमारे ट्रैवलिंग मेला सेटअप।",
    focus: "Regional Melas · Cultural Gatherings · Travelling Setups",
    hiFocus: "क्षेत्रीय मेले · सांस्कृतिक उत्सव · ट्रैवलिंग सेटअप",
    pinX: 142,
    pinY: 198.1,
    labelX: 144,
    labelY: 215,
    regionPath:
      "M140.8,156.5 L153,157.8 L145.7,170.8 L154.2,176 L167.6,177.3 L188.4,178.6 L199.3,189 L190.8,207.2 L172.5,221.5 L151.8,224.1 L137.1,222.8 L120,228 L101.7,222.8 L94.4,216.3 L100.5,200.7 L104.2,183.8 L126.1,169.5 Z",
  },
  {
    key: "delhi",
    name: "Delhi",
    hiName: "दिल्ली",
    region: "National Capital Territory",
    hiRegion: "राष्ट्रीय राजधानी क्षेत्र",
    summary:
      "Bringing family rides, festive attractions, and complete carnival setups to seasonal melas, fairs, and community celebrations across Delhi.",
    hiSummary:
      "दिल्ली में मौसमी मेलों, उत्सवों और सामुदायिक कार्यक्रमों के लिए पारिवारिक झूले और पूरा मेला सेटअप।",
    focus: "Seasonal Melas · Festive Fairs · Family Attractions",
    hiFocus: "मौसमी मेले · त्योहार मेले · पारिवारिक आकर्षण",
    pinX: 132,
    pinY: 132,
    labelX: 118,
    labelY: 97,
    regionPath:
      "M132,126 A6,6 0 1,0 132.01,126 Z",
  },
];

export function JourneyPresence() {
  const { t } = useLanguage();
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
      className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06] bg-gradient-to-b from-[#0B061C] via-[#130833] to-[#0B061C] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Narrative & Interactive State Selector */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.55 }}
            >
              <Eyebrow>{t("Our Journey & Presence", "हमारा सफ़र और पहुँच")}</Eyebrow>
              <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.5rem)] uppercase leading-[1.03] tracking-wide text-white">
                {t("Travelling Across", "जहाँ-जहाँ हम")}{" "}
                <span className="text-accent-yellow">
                  {t("North & Central India", "मेला लगाते हैं")}
                </span>
              </h2>
              <p className="mt-3.5 font-body text-sm leading-relaxed text-white/75 sm:text-base">
                {t(
                  "As an established travelling amusement operator, we transport, assemble, and run fairground setups wherever celebrations gather — maintaining regional presence across four core states.",
                  "हम जहाँ भी मेला या उत्सव हो, वहाँ पूरे झूले पहुँचाकर सेटअप और संचालन करते हैं — चार राज्यों में हमारी सक्रिय सेवा है।"
                )}
              </p>
            </motion.div>

            <div className="mt-7 space-y-3">
              {statesData.map((state) => {
                const isSelected = state.key === selectedState;
                return (
                  <button
                    key={state.key}
                    type="button"
                    onClick={() => setSelectedState(state.key)}
                    onMouseEnter={() => setSelectedState(state.key)}
                    className={cn(
                      "w-full rounded-xl border p-4 sm:p-5 text-left transition-all duration-300",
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
                            {t(state.name, state.hiName)}
                          </h3>
                          <p className="font-body text-[11px] uppercase tracking-[0.14em] text-white/55">
                            {t(state.region, state.hiRegion)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "h-2.5 w-2.5 shrink-0 rounded-full transition-colors",
                          isSelected ? "bg-accent-yellow" : "bg-white/20"
                        )}
                      />
                    </div>

                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="mt-3 border-t border-white/10 pt-3"
                      >
                        <p className="font-body text-xs leading-relaxed text-white/80 sm:text-sm">
                          {t(state.summary, state.hiSummary)}
                        </p>
                        <p className="mt-2 font-body text-[11px] font-medium uppercase tracking-[0.14em] text-accent-yellow">
                          {t(state.focus, state.hiFocus)}
                        </p>
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-7">
              <Link
                href="/#contact"
                onClick={scrollToContact}
                className="group inline-flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-[0.16em] text-accent-yellow transition hover:text-[#F5C451]"
              >
                <Compass className="h-4 w-4" />
                <span>{t("Invite Naaz Amusement To Your Event", "अपने मेले या आयोजन में बुलाएँ")}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Right Column: Geographically Projected India Map */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080414]/90 p-5 sm:p-7 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <span className="font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-yellow">
                    {t("Regional Footprint", "हमारा कार्य क्षेत्र")}
                  </span>
                  <h3 className="mt-1 font-display text-xl tracking-wide text-white">
                    {t("India Map — Core Presence", "भारत का नक्शा — मुख्य राज्य")}
                  </h3>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-accent-yellow/35 bg-accent-yellow/10 px-3.5 py-1 font-body text-[11px] font-medium text-accent-yellow">
                  {t(active.name, active.hiName)}
                </span>
              </div>

              <div className="relative mx-auto mt-5 aspect-[400/415] w-full max-w-[430px]">
                <svg
                  viewBox="0 0 400 415"
                  className="h-full w-full"
                  role="img"
                  aria-label="Map of India highlighting Rajasthan, Uttar Pradesh, Madhya Pradesh, and Delhi"
                >
                  <defs>
                    <radialGradient id="indiaRegionGlow" cx="38%" cy="42%" r="42%">
                      <stop offset="0%" stopColor="#EEA727" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#080414" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Subtle Cartographic Graticule */}
                  <g stroke="rgba(255,255,255,0.04)" strokeWidth="1">
                    <line x1="20" y1="100" x2="380" y2="100" />
                    <line x1="20" y1="200" x2="380" y2="200" />
                    <line x1="20" y1="300" x2="380" y2="300" />
                    <line x1="120" y1="15" x2="120" y2="400" />
                    <line x1="240" y1="15" x2="240" y2="400" />
                  </g>

                  <circle cx="145" cy="172" r="115" fill="url(#indiaRegionGlow)" />

                  {/* India Silhouette */}
                  <path
                    d={INDIA_OUTLINE_PATH}
                    fill="#140938"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />

                  {/* Highlighted State Boundaries */}
                  {statesData.map((state) => {
                    const isSelected = state.key === selectedState;
                    return (
                      <path
                        key={state.key}
                        d={state.regionPath}
                        onClick={() => setSelectedState(state.key)}
                        onMouseEnter={() => setSelectedState(state.key)}
                        className="cursor-pointer transition-all duration-300"
                        fill={
                          isSelected
                            ? "rgba(238, 167, 39, 0.38)"
                            : "rgba(238, 167, 39, 0.14)"
                        }
                        stroke={
                          isSelected
                            ? "#F5C451"
                            : "rgba(238, 167, 39, 0.5)"
                        }
                        strokeWidth={isSelected ? "2" : "1"}
                        strokeLinejoin="round"
                      />
                    );
                  })}

                  {/* Connecting Regional Corridor Lines */}
                  <path
                    d="M90.8,153.9 Q110,136 132,132"
                    fill="none"
                    stroke="rgba(245,196,81,0.55)"
                    strokeWidth="1.25"
                    strokeDasharray="3.5 3.5"
                  />
                  <path
                    d="M132,132 Q156,136 177.4,155.2"
                    fill="none"
                    stroke="rgba(245,196,81,0.55)"
                    strokeWidth="1.25"
                    strokeDasharray="3.5 3.5"
                  />
                  <path
                    d="M90.8,153.9 Q114,180 142,198.1"
                    fill="none"
                    stroke="rgba(245,196,81,0.55)"
                    strokeWidth="1.25"
                    strokeDasharray="3.5 3.5"
                  />
                  <path
                    d="M177.4,155.2 Q165,180 142,198.1"
                    fill="none"
                    stroke="rgba(245,196,81,0.55)"
                    strokeWidth="1.25"
                    strokeDasharray="3.5 3.5"
                  />

                  {/* State Markers & Labels */}
                  {statesData.map((state) => {
                    const isSelected = state.key === selectedState;
                    return (
                      <g
                        key={`pin-${state.key}`}
                        onClick={() => setSelectedState(state.key)}
                        onMouseEnter={() => setSelectedState(state.key)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle
                            cx={state.pinX}
                            cy={state.pinY}
                            r="13"
                            fill="rgba(238, 167, 39, 0.24)"
                          />
                        )}
                        <circle
                          cx={state.pinX}
                          cy={state.pinY}
                          r={isSelected ? "5.5" : "4"}
                          fill={isSelected ? "#EEA727" : "#FFFFFF"}
                          stroke="#080414"
                          strokeWidth="1.75"
                        />
                        {state.key === "delhi" && (
                          <line
                            x1={state.pinX}
                            y1={state.pinY - 5}
                            x2={state.labelX}
                            y2={state.labelY + 3}
                            stroke={
                              isSelected
                                ? "rgba(245,196,81,0.9)"
                                : "rgba(255,255,255,0.45)"
                            }
                            strokeWidth="1"
                          />
                        )}
                        <text
                          x={state.labelX}
                          y={state.labelY}
                          textAnchor="middle"
                          fill={isSelected ? "#F5C451" : "rgba(255,255,255,0.85)"}
                          fontSize="9.5"
                          fontWeight={isSelected ? "700" : "500"}
                          style={{
                            fontFamily: "var(--font-body), sans-serif",
                            paintOrder: "stroke",
                            stroke: "#080414",
                            strokeWidth: "3px",
                            strokeLinejoin: "round",
                          }}
                        >
                          {t(state.name, state.hiName)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs text-white/60">
                <span>{t("Hover or select a state", "किसी राज्य को चुनें")}</span>
                <span className="font-medium text-accent-yellow">
                  {t("Rajasthan · Uttar Pradesh · Madhya Pradesh · Delhi", "राजस्थान · उत्तर प्रदेश · मध्य प्रदेश · दिल्ली")}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
