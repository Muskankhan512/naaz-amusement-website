"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ChevronDown, Handshake } from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

export function Hero() {
  const { t } = useLanguage();
  const scrollToSection = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    const el = document.getElementById(sectionId);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#070512]"
    >
      {/* Background Photography */}
      <div className="absolute inset-0">
        <Image
          src="/hero-mela-new.png"
          alt="Illuminated amusement rides and carnival atmosphere at night by Naaz Amusement"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center scale-[1.03]"
        />
        {/* Sophisticated midnight-purple and dark-navy readability overlays */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#070512]/80 via-[#12072E]/55 to-[#0B061C]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,5,18,0.28)_0%,rgba(7,5,18,0.82)_100%)]"
        />
      </div>

      {/* Main Centered Hero Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-5 pt-28 pb-20 text-center sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5 flex items-center gap-3"
        >
          <span className="h-px w-8 bg-accent-yellow/70 sm:w-12" aria-hidden />
          <span className="font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-accent-yellow sm:text-xs">
            {t("India's Travelling Amusement Legacy", "भारत की ट्रैवलिंग एम्यूज़मेंट परंपरा")}
          </span>
          <span className="h-px w-8 bg-accent-yellow/70 sm:w-12" aria-hidden />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[clamp(3.25rem,10vw,7.25rem)] uppercase leading-[0.92] tracking-[0.05em] text-white"
        >
          NAAZ <span className="text-accent-yellow">AMUSEMENT</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 font-body text-lg font-medium tracking-wide text-[#F5C451] sm:text-2xl"
        >
          {t("“Bringing Joy, Creating Memories.”", "“खुशियाँ लाएँ, यादें बनाएँ।”")}
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 max-w-2xl font-body text-sm leading-relaxed text-white/80 sm:text-base md:text-lg"
        >
          {t(
            "Experience the thrill of unforgettable rides and entertainment with a trusted name in India's travelling amusement industry.",
            "परिवार और दोस्तों के साथ यादगार झूलों और मनोरंजन का मज़ा लीजिए — एक भरोसेमंद ट्रैवलिंग एम्यूज़मेंट नाम के साथ।"
          )}
        </motion.p>

        {/* Two Prominent CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9 flex w-full max-w-md flex-col items-stretch justify-center gap-3.5 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-5"
        >
          <Link
            href="/#rides"
            onClick={(e) => scrollToSection(e, "rides")}
            className="group inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-accent-yellow px-8 font-body text-xs font-semibold uppercase tracking-[0.16em] text-[#0B061C] shadow-[0_12px_30px_-10px_rgba(238,167,39,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#F5BA47]"
          >
            <span>{t("Explore Our Rides", "हमारे झूले देखें")}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>

          <Link
            href="/#contact"
            onClick={(e) => scrollToSection(e, "contact")}
            className="group inline-flex h-13 items-center justify-center gap-2.5 rounded-full border border-white/30 bg-white/[0.06] px-8 font-body text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-accent-yellow hover:bg-white/10 hover:text-accent-yellow"
          >
            <Handshake className="h-4 w-4" />
            <span>{t("Partner With Us", "हमारे साथ जुड़ें")}</span>
          </Link>
        </motion.div>
      </div>

      {/* Subtle Scroll Indicator */}
      <motion.a
        href="#about"
        onClick={(e) => scrollToSection(e, "about")}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.6 }}
        aria-label="Scroll to About Naaz Amusement"
        className="absolute bottom-7 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center gap-1.5 text-white/55 transition-colors hover:text-accent-yellow"
      >
        <span className="font-body text-[10px] uppercase tracking-[0.25em]">{t("Scroll", "नीचे देखें")}</span>
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </motion.a>
    </section>
  );
}
