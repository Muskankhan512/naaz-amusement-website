"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Eyebrow } from "@/components/shared/eyebrow";
import { site, waLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/shared/language-provider";

const enquiryCategories = [
  {
    id: "mela-organizer",
    label: "Mela Organizers",
    hiLabel: "मेला आयोजक",
    description: "Regional fairs, seasonal melas, and multi-ride ground setups",
    hiDescription: "क्षेत्रीय मेले, मौसमी मेले और बड़े झूला सेटअप",
  },
  {
    id: "event-organizer",
    label: "Event Organizers",
    hiLabel: "इवेंट आयोजक",
    description: "City carnivals, public exhibitions, and community festivals",
    hiDescription: "शहर के मेले, प्रदर्शनियाँ और सामुदायिक उत्सव",
  },
  {
    id: "business-partnership",
    label: "Business Partnerships",
    hiLabel: "व्यापारिक साझेदारी",
    description: "Long-term venue collaborations and seasonal fairground tie-ups",
    hiDescription: "लंबे समय की साझेदारी और मौसमी मेला सहयोग",
  },
  {
    id: "general-enquiry",
    label: "General Enquiries",
    hiLabel: "सामान्य पूछताछ",
    description: "Ride details, availability across states, or general questions",
    hiDescription: "झूलों की जानकारी, उपलब्धता या अन्य सवाल",
  },
] as const;

const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name (min 2 characters)."),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{10,16}$/, "Please enter a valid phone number (at least 10 digits)."),
  email: z.string().trim().email("Please enter a valid email address."),
  enquiryType: z.enum([
    "mela-organizer",
    "event-organizer",
    "business-partnership",
    "general-enquiry",
  ]),
  eventCity: z.string().trim().min(2, "Please enter your city or state."),
  eventDate: z.string().min(1, "Please select a tentative date."),
  notes: z
    .string()
    .trim()
    .min(10, "Please share a brief overview (at least 10 characters)."),
});

type EnquiryFormData = z.infer<typeof enquirySchema>;

export function BusinessEnquiry() {
  const { t } = useLanguage();
  const [submittedPayload, setSubmittedPayload] = useState<EnquiryFormData | null>(
    null
  );
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormData>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      enquiryType: "mela-organizer",
      eventCity: "",
      eventDate: "",
      notes: "",
    },
  });

  const onSubmit = async (data: EnquiryFormData) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    const selectedCategory =
      enquiryCategories.find((c) => c.id === data.enquiryType) ??
      enquiryCategories[0];

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          phone: data.phone,
          email: data.email,
          eventCity: data.eventCity,
          eventDate: data.eventDate,
          packageId: selectedCategory.id,
          packageName: selectedCategory.label,
          notes: data.notes,
          source: "homepage",
        }),
      });

      if (!res.ok) {
        throw new Error("Unable to save enquiry right now.");
      }

      toast.success("Enquiry submitted successfully.");
      setSubmittedPayload(data);
      reset();
    } catch {
      toast.error(
        "Unable to submit online right now. You can send your enquiry directly via WhatsApp or phone."
      );
    } finally {
      submittingRef.current = false;
    }
  };

  const buildWhatsappMessage = (data: EnquiryFormData) => {
    const cat =
      enquiryCategories.find((c) => c.id === data.enquiryType)?.label ??
      "Business Enquiry";
    return [
      "Hello Naaz Amusement Team,",
      `Enquiry Type: ${cat}`,
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${data.email}`,
      `City/State: ${data.eventCity}`,
      `Target Date: ${data.eventDate}`,
      `Details: ${data.notes}`,
    ].join("\n");
  };

  const inputBase =
    "w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 font-body text-sm text-white placeholder-white/35 outline-none transition focus:border-accent-yellow focus:bg-white/[0.07] focus:ring-1 focus:ring-accent-yellow/40";

  return (
    <section
      id="contact"
      className="relative isolate scroll-mt-20 overflow-hidden border-t border-white/[0.06] bg-[#070512] py-14 sm:py-16 lg:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-1/4 -z-10 h-96 w-96 rounded-full bg-[#3A168B]/15 blur-[130px]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Who We Work With + Verified Contact Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col justify-between lg:col-span-5"
          >
            <div>
              <Eyebrow>{t("Contact & Business Enquiry", "संपर्क और व्यापारिक पूछताछ")}</Eyebrow>
              <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] uppercase leading-[1.02] tracking-wide text-white">
                {t("Partner With", "जुड़िए")}{" "}
                <span className="text-accent-yellow">Naaz Amusement</span>{" "}
                {t("", "के साथ")}
              </h2>
              <p className="mt-4 font-body text-sm leading-relaxed text-white/75 sm:text-base">
                {t(
                  "Connect with our team for fairground ride installations, seasonal setups, or organizational collaborations across Rajasthan, Uttar Pradesh, Madhya Pradesh, and Delhi.",
                  "राजस्थान, उत्तर प्रदेश, मध्य प्रदेश और दिल्ली में मेला सेटअप, झूले लगाने या साझेदारी के लिए हमारी टीम से संपर्क करें।"
                )}
              </p>

              {/* Audience Tags */}
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {enquiryCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                  >
                    <h3 className="font-display text-lg tracking-wide text-accent-yellow">
                      {t(cat.label, cat.hiLabel)}
                    </h3>
                    <p className="mt-1 font-body text-xs leading-relaxed text-white/65">
                      {t(cat.description, cat.hiDescription)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Contact Channels from site.ts */}
            <div className="mt-8 space-y-3 border-t border-white/10 pt-8">
              <a
                href={`tel:${site.phone}`}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-accent-yellow/40 hover:bg-white/[0.04]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-yellow/10 text-accent-yellow">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <span className="block font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                    {t("Phone", "फ़ोन")}
                  </span>
                  <span className="font-body text-sm font-medium text-white">
                    {site.phone}
                  </span>
                </div>
              </a>

              <a
                href={`mailto:${site.email}`}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-accent-yellow/40 hover:bg-white/[0.04]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-yellow/10 text-accent-yellow">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <span className="block font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                    {t("Email", "ईमेल")}
                  </span>
                  <span className="font-body text-sm font-medium text-white">
                    {site.email}
                  </span>
                </div>
              </a>

              <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-yellow/10 text-accent-yellow">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <span className="block font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                    {t("Travelling Operations", "कार्य क्षेत्र")}
                  </span>
                  <span className="font-body text-sm text-white/85">
                    {t("Rajasthan · Uttar Pradesh · Madhya Pradesh · Delhi", "राजस्थान · उत्तर प्रदेश · मध्य प्रदेश · दिल्ली")}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Validated Business Enquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-7"
          >
            <div className="rounded-2xl border border-white/10 bg-[#11082B]/75 p-6 shadow-2xl backdrop-blur-md sm:p-9">
              {submittedPayload ? (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-5 font-display text-3xl tracking-wide text-white">
                    {t("Enquiry Received", "आपका संदेश मिल गया")}
                  </h3>
                  <p className="mx-auto mt-3 max-w-md font-body text-sm leading-relaxed text-white/75">
                    {t(
                      `Thank you, ${submittedPayload.name}. Your business enquiry has been recorded and our team will reach out to discuss your fairground or event requirements.`,
                      `धन्यवाद, ${submittedPayload.name}। आपकी पूछताछ दर्ज हो गई है, हमारी टीम जल्द आपसे संपर्क करेगी।`
                    )}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={waLink(buildWhatsappMessage(submittedPayload))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-accent-yellow px-6 py-3 font-body text-xs font-semibold uppercase tracking-[0.14em] text-[#0B061C] transition hover:bg-[#F5BA47]"
                    >
                      <MessageSquare className="h-4 w-4" />
                      {t("Connect on WhatsApp", "WhatsApp पर बात करें")}
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmittedPayload(null)}
                      className="rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 font-body text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:border-white/40"
                    >
                      {t("Send Another Enquiry", "दूसरी पूछताछ भेजें")}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-7 flex items-center justify-between border-b border-white/10 pb-5">
                    <div>
                      <h3 className="font-display text-2xl tracking-wide text-white sm:text-3xl">
                        {t("Business & Event Enquiry Form", "मेला और व्यापारिक पूछताछ फ़ॉर्म")}
                      </h3>
                      <p className="mt-1 font-body text-xs text-white/60">
                        {t("All fields marked with * are required.", "* लगे सभी हिस्से भरना ज़रूरी है।")}
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="enquiry-name"
                          className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                        >
                          {t("Full Name *", "पूरा नाम *")}
                        </label>
                        <input
                          id="enquiry-name"
                          type="text"
                          placeholder={t("Your full name", "अपना पूरा नाम लिखें")}
                          {...register("name")}
                          className={cn(inputBase, errors.name && "border-red-400")}
                        />
                        {errors.name && (
                          <p className="mt-1.5 font-body text-xs text-red-400">
                            {errors.name.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="enquiry-phone"
                          className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                        >
                          {t("Phone Number *", "फ़ोन नंबर *")}
                        </label>
                        <input
                          id="enquiry-phone"
                          type="tel"
                          placeholder="+91 98XXXXXXXX"
                          {...register("phone")}
                          className={cn(inputBase, errors.phone && "border-red-400")}
                        />
                        {errors.phone && (
                          <p className="mt-1.5 font-body text-xs text-red-400">
                            {errors.phone.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="enquiry-email"
                          className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                        >
                          {t("Email Address *", "ईमेल पता *")}
                        </label>
                        <input
                          id="enquiry-email"
                          type="email"
                          placeholder="you@organization.com"
                          {...register("email")}
                          className={cn(inputBase, errors.email && "border-red-400")}
                        />
                        {errors.email && (
                          <p className="mt-1.5 font-body text-xs text-red-400">
                            {errors.email.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="enquiry-type"
                          className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                        >
                          {t("Enquiry Category *", "पूछताछ का प्रकार *")}
                        </label>
                        <select
                          id="enquiry-type"
                          {...register("enquiryType")}
                          className={cn(
                            inputBase,
                            "[&>option]:bg-[#12072E] [&>option]:text-white"
                          )}
                        >
                          {enquiryCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {t(cat.label, cat.hiLabel)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="enquiry-city"
                          className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                        >
                          {t("City / State *", "शहर / राज्य *")}
                        </label>
                        <input
                          id="enquiry-city"
                          type="text"
                          placeholder={t("e.g. Jaipur, Rajasthan", "जैसे जयपुर, राजस्थान")}
                          {...register("eventCity")}
                          className={cn(
                            inputBase,
                            errors.eventCity && "border-red-400"
                          )}
                        />
                        {errors.eventCity && (
                          <p className="mt-1.5 font-body text-xs text-red-400">
                            {errors.eventCity.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="enquiry-date"
                          className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                        >
                          {t("Tentative Event Date *", "आयोजन की संभावित तारीख *")}
                        </label>
                        <input
                          id="enquiry-date"
                          type="date"
                          min={new Date().toISOString().split("T")[0]}
                          {...register("eventDate")}
                          className={cn(
                            inputBase,
                            "[color-scheme:dark]",
                            errors.eventDate && "border-red-400"
                          )}
                        />
                        {errors.eventDate && (
                          <p className="mt-1.5 font-body text-xs text-red-400">
                            {errors.eventDate.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="enquiry-notes"
                        className="mb-2 block font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70"
                      >
                        {t("Event / Partnership Details *", "आयोजन / साझेदारी की जानकारी *")}
                      </label>
                      <textarea
                        id="enquiry-notes"
                        rows={4}
                        placeholder={t(
                          "Share ground details, preferred rides, duration, or partnership requirements...",
                          "मैदान, पसंदीदा झूलों, समय या साझेदारी के बारे में बताएँ..."
                        )}
                        {...register("notes")}
                        className={cn(
                          inputBase,
                          "resize-none",
                          errors.notes && "border-red-400"
                        )}
                      />
                      {errors.notes && (
                        <p className="mt-1.5 font-body text-xs text-red-400">
                          {errors.notes.message}
                        </p>
                      )}
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex h-13 w-full items-center justify-center gap-2.5 rounded-full bg-accent-yellow px-8 font-body text-xs font-semibold uppercase tracking-[0.16em] text-[#0B061C] shadow-[0_12px_30px_-10px_rgba(238,167,39,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#F5BA47] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{t("Submitting Enquiry...", "भेजा जा रहा है...")}</span>
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            <span>{t("Submit Business Enquiry", "पूछताछ भेजें")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
