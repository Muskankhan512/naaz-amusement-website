"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { motion } from "motion/react";
import {
  MapPin,
  Phone,
  Mail,
  MessageSquare,
  Sparkles,
  Navigation,
  Send,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { site, waLink } from "@/lib/site";
import { useLanguage } from "@/components/shared/language-provider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const contactCategories = [
  { id: "mela-organizer", label: "Mela Organizers", hiLabel: "मेला आयोजक" },
  { id: "event-organizer", label: "Event Organizers", hiLabel: "इवेंट आयोजक" },
  { id: "business-partnership", label: "Business Partnerships", hiLabel: "व्यापारिक साझेदारी" },
  { id: "general-enquiry", label: "General Enquiries", hiLabel: "सामान्य पूछताछ" },
] as const;

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters." }),
  email: z
    .string()
    .trim()
    .email({ message: "Please enter a valid email address." }),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{10,18}$/, {
      message: "Phone number must be at least 10 digits.",
    }),
  enquiryType: z.enum([
    "mela-organizer",
    "event-organizer",
    "business-partnership",
    "general-enquiry",
  ]),
  eventCity: z
    .string()
    .trim()
    .min(2, { message: "Please enter your event city or state." }),
  eventDate: z.string().min(1, { message: "Please select a tentative date." }),
  message: z
    .string()
    .trim()
    .min(10, { message: "Message must be at least 10 characters." }),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const { t } = useLanguage();
  const [submittedData, setSubmittedData] = useState<ContactFormValues | null>(
    null
  );
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      enquiryType: "mela-organizer",
      eventCity: "",
      eventDate: "",
      message: "",
    },
  });

  const onSubmit = async (data: ContactFormValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    const category =
      contactCategories.find((c) => c.id === data.enquiryType) ??
      contactCategories[0];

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
          packageId: category.id,
          packageName: category.label,
          notes: data.message,
          source: "contact",
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || "Failed to submit enquiry.");
      }

      toast.success("Enquiry saved! Our team will contact you shortly.");
      setSubmittedData(data);
      reset();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to submit inquiry. Please try again."
      );
    } finally {
      submittingRef.current = false;
    }
  };

  const buildWhatsappText = (data: ContactFormValues) => {
    const category =
      contactCategories.find((c) => c.id === data.enquiryType)?.label ??
      "General Enquiry";
    return [
      "New Enquiry — Naaz Amusement",
      `Category: ${category}`,
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${data.email}`,
      `City/State: ${data.eventCity}`,
      `Event Date: ${data.eventDate}`,
      `Message: ${data.message}`,
    ].join("\n");
  };

  const inputClasses =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-[0.95rem] text-white placeholder-white/30 outline-none transition-all focus:border-accent-yellow focus:bg-white/10 focus:ring-1 focus:ring-accent-yellow/50";
  const labelClasses =
    "mb-2 block font-display text-[0.75rem] uppercase tracking-widest text-white/50";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-deep-purple text-white">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[20%] left-[-10%] h-[50%] w-[45%] rounded-full bg-purple-600/10 blur-[130px] mix-blend-screen" />
        <div className="absolute bottom-[20%] right-[-10%] h-[50%] w-[45%] rounded-full bg-accent-magenta/10 blur-[130px] mix-blend-screen" />
      </div>

      <Header />

      <main className="relative z-10 flex-1 pt-28 pb-20 md:pt-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header section */}
          <div className="max-w-3xl">
            <span className="flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.2em] text-accent-yellow">
              <Sparkles className="h-4 w-4 animate-pulse text-accent-yellow" />
              {t("CONTACT OUR HELPDESK", "हमसे संपर्क करें")}
            </span>
            <h1 className="mt-4 font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none tracking-wide text-white">
              {t("Get In Touch", "हमारी टीम से")} <br />
              <span className="text-accent-yellow">{t("With Our Team", "जुड़िए")}</span>
            </h1>
            <p className="mt-6 text-base leading-relaxed text-white/70">
              {t(
                "Have questions about mela setups, custom ride installations, business partnerships, or upcoming events? Submit your enquiry below and our team will respond shortly.",
                "मेला सेटअप, झूले लगाने, साझेदारी या आने वाले आयोजनों के बारे में कोई सवाल हो, तो नीचे संदेश भेजें — हमारी टीम जल्द जवाब देगी।"
              )}
            </p>
          </div>

          {/* Grid Layout: Contact Info vs Form */}
          <div className="mt-16 grid grid-cols-1 items-stretch gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
            {/* Left Column: Contact Cards */}
            <div className="flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="flex items-center gap-4 rounded-[1.5rem] border border-white/10 bg-white/[0.01] p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-yellow/10 text-accent-yellow">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block font-display text-[10px] uppercase tracking-widest text-white/40">
                      {t("Call Helpdesk", "फ़ोन करें")}
                    </span>
                    <a
                      href={`tel:${site.phone}`}
                      className="text-sm font-semibold transition hover:text-accent-yellow"
                    >
                      {site.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-[1.5rem] border border-white/10 bg-white/[0.01] p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-yellow/10 text-accent-yellow">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block font-display text-[10px] uppercase tracking-widest text-white/40">
                      {t("Email Support", "ईमेल करें")}
                    </span>
                    <a
                      href={`mailto:${site.email}`}
                      className="text-sm font-semibold transition hover:text-accent-yellow"
                    >
                      {site.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-[1.5rem] border border-white/10 bg-white/[0.01] p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-yellow/10 text-accent-yellow">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block font-display text-[10px] uppercase tracking-widest text-white/40">
                      {t("Service Area", "कार्य क्षेत्र")}
                    </span>
                    <span className="block text-xs leading-relaxed text-white/80">
                      {t(
                        "Rajasthan, Uttar Pradesh, Madhya Pradesh & Delhi",
                        "राजस्थान, उत्तर प्रदेश, मध्य प्रदेश और दिल्ली"
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.8rem] border border-white/10 bg-white/[0.02] p-8">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-accent-magenta/5 to-transparent" />
                <div className="relative z-10">
                  <h4 className="font-display text-xl text-white">
                    {t("Quick WhatsApp Desk", "सीधे WhatsApp पर बात करें")}
                  </h4>
                  <p className="mt-3 text-xs leading-relaxed text-white/60">
                    {t(
                      "Prefer a direct chat for urgent mela coordination or event dates? Reach us immediately on WhatsApp.",
                      "मेला सेटअप या तारीखों के लिए तुरंत बात करनी हो तो WhatsApp पर सीधा मैसेज करें।"
                    )}
                  </p>
                </div>
                <div className="relative z-10 mt-8">
                  <a
                    href={waLink(
                      "Hello Naaz Amusement Team, I would like to connect regarding an event or business enquiry."
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-accent-yellow px-6 py-3 font-display text-xs font-semibold tracking-widest text-deep-purple shadow-md transition hover:scale-[1.02]"
                  >
                    <Navigation className="h-4 w-4" />
                    {t("CHAT ON WHATSAPP", "WhatsApp पर चैट करें")}
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Form Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-[2rem] border border-white/10 bg-white/[0.02] p-8 shadow-xl backdrop-blur-md sm:p-10"
            >
              {submittedData ? (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-5 font-display text-3xl tracking-wide text-white">
                    Enquiry Submitted
                  </h3>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/75">
                    Thank you, {submittedData.name}. Your enquiry has been saved for our team to review and respond.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={waLink(buildWhatsappText(submittedData))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-accent-yellow px-6 py-3 font-display text-xs font-semibold uppercase tracking-widest text-deep-purple transition hover:bg-accent-yellow/90"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Also Send on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmittedData(null)}
                      className="rounded-full border border-white/20 bg-white/5 px-6 py-3 font-display text-xs uppercase tracking-widest text-white transition hover:border-white/40"
                    >
                      Submit Another
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-6 flex items-center gap-2">
                    <MessageSquare className="h-6 w-6 text-accent-yellow" />
                    <h3 className="font-display text-2xl tracking-wide text-white">
                      {t("Send Business Enquiry", "पूछताछ भेजें")}
                    </h3>
                  </div>

                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                    className="space-y-5"
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className={labelClasses}>{t("Full Name *", "पूरा नाम *")}</label>
                        <input
                          type="text"
                          placeholder={t("e.g. Rahul Sharma", "जैसे राहुल शर्मा")}
                          {...register("name")}
                          className={cn(
                            inputClasses,
                            errors.name && "border-red-500"
                          )}
                        />
                        {errors.name && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {errors.name.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className={labelClasses}>{t("Phone Number *", "फ़ोन नंबर *")}</label>
                        <input
                          type="tel"
                          placeholder="e.g. +91 9876543210"
                          {...register("phone")}
                          className={cn(
                            inputClasses,
                            errors.phone && "border-red-500"
                          )}
                        />
                        {errors.phone && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {errors.phone.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className={labelClasses}>{t("Email Address *", "ईमेल पता *")}</label>
                        <input
                          type="email"
                          placeholder="e.g. rahul@example.com"
                          {...register("email")}
                          className={cn(
                            inputClasses,
                            errors.email && "border-red-500"
                          )}
                        />
                        {errors.email && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {errors.email.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className={labelClasses}>{t("Enquiry Category *", "पूछताछ का प्रकार *")}</label>
                        <select
                          {...register("enquiryType")}
                          className={cn(
                            inputClasses,
                            "[&>option]:bg-[#16093F] [&>option]:text-white"
                          )}
                        >
                          {contactCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {t(cat.label, cat.hiLabel)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className={labelClasses}>
                          {t("Event Location / City *", "आयोजन का शहर / जगह *")}
                        </label>
                        <input
                          type="text"
                          placeholder={t("e.g. Jaipur, Rajasthan", "जैसे जयपुर, राजस्थान")}
                          {...register("eventCity")}
                          className={cn(
                            inputClasses,
                            errors.eventCity && "border-red-500"
                          )}
                        />
                        {errors.eventCity && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {errors.eventCity.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className={labelClasses}>
                          {t("Tentative Event Date *", "आयोजन की संभावित तारीख *")}
                        </label>
                        <input
                          type="date"
                          min={new Date().toISOString().split("T")[0]}
                          {...register("eventDate")}
                          className={cn(
                            inputClasses,
                            "[color-scheme:dark]",
                            errors.eventDate && "border-red-500"
                          )}
                        />
                        {errors.eventDate && (
                          <p className="mt-1 text-[11px] text-red-400">
                            {errors.eventDate.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className={labelClasses}>
                        {t("Enquiry Details / Message *", "पूछताछ / संदेश *")}
                      </label>
                      <textarea
                        rows={4}
                        placeholder={t(
                          "Describe your mela, event dates, location, or ride requirements...",
                          "अपने मेले, तारीखों, जगह या झूलों की ज़रूरत के बारे में लिखें..."
                        )}
                        {...register("message")}
                        className={cn(
                          inputClasses,
                          "resize-none",
                          errors.message && "border-red-500"
                        )}
                      />
                      {errors.message && (
                        <p className="mt-1 text-[11px] text-red-400">
                          {errors.message.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="group relative flex h-14 w-full items-center justify-center gap-2.5 overflow-hidden rounded-full bg-accent-yellow font-display text-[1rem] tracking-[0.1em] text-deep-purple transition-all hover:scale-[1.01] hover:shadow-[0_0_20px_rgba(238,167,39,0.3)] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4.5 w-4.5 animate-spin" />
                            <span>{t("SAVING ENQUIRY...", "भेजा जा रहा है...")}</span>
                          </>
                        ) : (
                          <>
                            <Send className="h-4.5 w-4.5" />
                            <span>{t("SUBMIT BUSINESS ENQUIRY", "पूछताछ भेजें")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
