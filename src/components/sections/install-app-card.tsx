"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function detectIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1)
  );
}

export function InstallAppCard() {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    setMounted(true);
    setInstalled(isStandaloneMode());
    setIsIos(detectIosDevice());

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const onDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) setInstalled(true);
    };

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowInstructions(false);
    };

    mediaQuery.addEventListener("change", onDisplayModeChange);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      mediaQuery.removeEventListener("change", onDisplayModeChange);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  // Hide card once app is already installed.
  if (installed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    setShowInstructions((prev) => !prev);
  };

  return (
    <section
      aria-label="Install Naaz Amusement app"
      className="relative border-t border-white/[0.06] bg-gradient-to-b from-[#070512] to-[#0B061C] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-accent-yellow/25 bg-[#12082B]/85 p-5 shadow-[0_18px_45px_-22px_rgba(238,167,39,0.28)] sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#16093F] shadow-lg sm:h-16 sm:w-16">
                <Image
                  src="/icons/icon-192.png"
                  alt="Naaz Amusement app icon"
                  fill
                  loading="lazy"
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div>
                <h2 className="font-display text-2xl tracking-wide text-white sm:text-3xl">
                  {t("Get the Naaz app", "Naaz ऐप अपने फ़ोन में रखें")}
                </h2>
                <p className="mt-1 font-body text-xs leading-relaxed text-white/70 sm:text-sm">
                  {t(
                    "Open Naaz Amusement full-screen right from your home screen with one tap.",
                    "होम स्क्रीन से एक टैप में Naaz Amusement को सीधे ऐप की तरह खोलें।"
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent-yellow px-7 font-body text-xs font-semibold uppercase tracking-[0.14em] text-[#0B061C] shadow-[0_10px_25px_-10px_rgba(238,167,39,0.55)] transition hover:bg-[#F5BA47]"
            >
              <Download className="h-4 w-4" />
              <span>{t("Download now", "अभी डाउनलोड करें")}</span>
            </button>
          </div>

          {mounted && showInstructions && (
            <div className="relative mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-4 pr-10 font-body text-xs leading-relaxed text-white/85 sm:text-sm">
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label={t("Close instructions", "निर्देश बंद करें")}
                className="absolute top-3 right-3 rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {isIos ? (
                <div className="space-y-2.5">
                  <p className="font-semibold text-accent-yellow">
                    {t(
                      "To install on iPhone / iPad:",
                      "iPhone / iPad पर इंस्टॉल करने के लिए:"
                    )}
                  </p>
                  <ol className="space-y-2 text-white/80">
                    <li className="flex items-center gap-2">
                      <Share className="h-4 w-4 shrink-0 text-accent-yellow" />
                      <span>
                        {t(
                          "1. Tap the Share button in Safari.",
                          "1. Safari में Share बटन पर टैप करें।"
                        )}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <PlusSquare className="h-4 w-4 shrink-0 text-accent-yellow" />
                      <span>
                        {t(
                          "2. Select “Add to Home Screen”.",
                          "2. “Add to Home Screen” चुनें।"
                        )}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4 shrink-0 text-accent-yellow" />
                      <span>
                        {t(
                          "3. Tap “Add” in the top-right corner.",
                          "3. ऊपर दाएँ कोने में “Add” दबाएँ।"
                        )}
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <p className="text-white/80">
                  {t(
                    "Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.",
                    "अपने ब्राउज़र मेन्यू (⋮) में जाकर “Install app” या “Add to Home screen” चुनें।"
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
