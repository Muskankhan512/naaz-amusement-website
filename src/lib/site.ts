export const site = {
  name: "Naaz Amusement",
  tagline: "A family amusement ride operator since 1986, serving melas and celebrations across Rajasthan, Uttar Pradesh, Madhya Pradesh & Delhi.",
  description:
    "A family business since 1986, Naaz Amusement brings carnival rides and mela setups to celebrations across Rajasthan, Uttar Pradesh, Madhya Pradesh, and Delhi — creating memories for generations of families, one mela at a time.",
  legacyYears: 40,
  ridesCount: "20+",
  trustedSince: "1986",
  bookingUrl: "/book",
  whatsapp: "+919026752751",
  instagram: "naazamusementjaipur",
  facebook: "naazamusementjaipur",
  youtube: "naazamusementjaipur",
  fbPixelId: process.env.NEXT_PUBLIC_FB_PIXEL_ID ?? "",
  address:
    "Rajasthan, Uttar Pradesh, Madhya Pradesh & Delhi — Pan North & Central India Operations",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Naaz+Amusement+Jaipur",
  email: "naazamusement@gmail.com",
  phone: "+91-9026752751",
} as const;

export const waLink = (text: string) => {
  const phone = site.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
};
