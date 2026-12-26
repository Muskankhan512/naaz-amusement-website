"use client";

import Link from "next/link";
import { site } from "@/lib/site";
import { useLanguage } from "@/components/shared/language-provider";

const quickLinks = [
  { label: "Home", hiLabel: "होम", href: "/" },
  { label: "About Us", hiLabel: "हमारे बारे में", href: "/about" },
  { label: "Our Rides", hiLabel: "हमारे झूले", href: "/attractions" },
  { label: "Book Tickets", hiLabel: "टिकट बुक करें", href: "/book" },
  { label: "Contact Us", hiLabel: "संपर्क करें", href: "/contact" },
];

const exploreLinks = [
  { label: "Attractions", hiLabel: "आकर्षण व झूले", href: "/#rides" },
  { label: "Presence & Events", hiLabel: "राज्य व मेले", href: "/#events" },
  { label: "Photo Gallery", hiLabel: "फोटो गैलरी", href: "/#gallery" },
  { label: "Business Enquiry", hiLabel: "व्यापारिक पूछताछ", href: "/#contact" },
  { label: "Ticket Info", hiLabel: "टिकट जानकारी", href: "/ticket-info" },
];

const importantLinks = [
  { label: "Terms & Conditions", hiLabel: "नियम व शर्तें", href: "/terms" },
  { label: "Privacy Policy", hiLabel: "गोपनीयता नीति", href: "/privacy" },
  { label: "Refund Policy", hiLabel: "रिफंड नीति", href: "/refund" },
  { label: "Safety Guidelines", hiLabel: "सुरक्षा निर्देश", href: "/safety" },
];

const socialLinks = [
  { label: "Instagram", href: `https://instagram.com/${site.instagram}` },
  { label: "Facebook", href: `https://facebook.com/${site.facebook}` },
  { label: "YouTube", href: `https://youtube.com/@${site.youtube}` },
  { label: "Google Maps", href: site.mapsUrl },
];

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="relative border-t border-white/10 bg-[#070512] pt-16 pb-10 text-white sm:pt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
        {/* Brand Column */}
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" className="inline-block">
            <span className="font-display text-2xl tracking-[0.08em] text-white">
              NAAZ <span className="text-accent-yellow">AMUSEMENT</span>
            </span>
          </Link>
          <p className="mt-4 font-body text-xs leading-relaxed text-white/65">
            {t(
              "“Bringing Joy, Creating Memories.” A family travelling amusement business serving melas and celebrations across Rajasthan, Uttar Pradesh, Madhya Pradesh, and Delhi.",
              "“खुशियाँ लाएँ, यादें बनाएँ।” एक पारिवारिक ट्रैवलिंग एम्यूज़मेंट व्यवसाय, जो राजस्थान, उत्तर प्रदेश, मध्य प्रदेश और दिल्ली के मेलों और उत्सवों में सेवा देता है।"
            )}
          </p>
          <div className="mt-5 space-y-1.5 font-body text-xs text-white/75">
            <p>
              <a href={`tel:${site.phone}`} className="transition hover:text-accent-yellow">
                {site.phone}
              </a>
            </p>
            <p>
              <a href={`mailto:${site.email}`} className="transition hover:text-accent-yellow">
                {site.email}
              </a>
            </p>
          </div>
        </div>

        <FooterColumn title={t("Quick Links", "ज़रूरी लिंक")}>
          {quickLinks.map((l) => (
            <FooterLink key={l.label} label={t(l.label, l.hiLabel)} href={l.href} />
          ))}
        </FooterColumn>

        <FooterColumn title={t("Explore", "और देखें")}>
          {exploreLinks.map((l) => (
            <FooterLink key={l.label} label={t(l.label, l.hiLabel)} href={l.href} />
          ))}
        </FooterColumn>

        <FooterColumn title={t("Policies", "नीतियाँ")}>
          {importantLinks.map((l) => (
            <FooterLink key={l.label} label={t(l.label, l.hiLabel)} href={l.href} />
          ))}
        </FooterColumn>

        <FooterColumn title={t("Connect", "जुड़ें")}>
          {socialLinks.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                target="_blank"
                rel="noreferrer noopener"
                className="font-body text-sm text-white/75 transition hover:text-accent-yellow"
              >
                {l.label}
              </a>
            </li>
          ))}
        </FooterColumn>
      </div>

      {/* Bottom Bar */}
      <div className="mx-auto mt-14 flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-white/10 px-4 pt-6 text-center font-body text-xs text-white/50 sm:px-6 md:flex-row lg:px-8">
        <p>
          &copy; {new Date().getFullYear()} {site.name}. {t("All rights reserved.", "सर्वाधिकार सुरक्षित।")}
        </p>
        <p>{t("Rajasthan · Uttar Pradesh · Madhya Pradesh · Delhi", "राजस्थान · उत्तर प्रदेश · मध्य प्रदेश · दिल्ली")}</p>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="font-display text-lg uppercase tracking-wider text-accent-yellow">
        {title}
      </h4>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ label, href }: { label: string; href: string }) {
  return (
    <li>
      <Link
        href={href}
        className="font-body text-sm text-white/75 transition hover:text-accent-yellow"
      >
        {label}
      </Link>
    </li>
  );
}
