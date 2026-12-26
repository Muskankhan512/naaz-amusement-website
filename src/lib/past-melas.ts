export type PastMela = {
  slug: string;
  name: string;
  category: string;
  location: string;
  /** Path under /public (e.g. "/kuchaman-mela.jpg"). Leave empty until photo is ready. */
  image: string;
  alt?: string;
};

/**
 * Add future melas as a new object in this array.
 * Only entries with a non-empty `image` path render on the live production site.
 */
export const pastMelas: PastMela[] = [
  {
    slug: "kuchaman-city-mela",
    name: "Kuchaman City Mela",
    category: "Mela",
    location: "Kuchaman City, Rajasthan",
    image: "",
    alt: "Naaz Amusement rides at Kuchaman City Mela",
  },
  {
    slug: "pilani-trade-fair",
    name: "Pilani Trade Fair",
    category: "Trade Fair",
    location: "Pilani, Rajasthan",
    image: "",
    alt: "Naaz Amusement setup at Pilani Trade Fair",
  },
];
