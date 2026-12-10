import Ride from "@/models/Ride";
import { rides as defaultRides } from "@/lib/rides";

export type RequestedTicketItem = {
  rideSlug?: unknown;
  quantity?: unknown;
};

export type PricedSaleItem = {
  rideSlug: string;
  rideName: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
};

const FORBIDDEN_PRICE_KEYS = [
  "price",
  "pricePaise",
  "unitPricePaise",
  "total",
  "totalPaise",
  "totalPrice",
  "amount",
  "amountPaise",
  "discount",
  "discountPaise",
];

export function hasTamperedPriceFields(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const obj = body as Record<string, unknown>;
  for (const key of FORBIDDEN_PRICE_KEYS) {
    if (key in obj && obj[key] !== undefined) return true;
  }
  if (Array.isArray(obj.items)) {
    for (const item of obj.items) {
      if (item && typeof item === "object") {
        for (const key of FORBIDDEN_PRICE_KEYS) {
          if (key in (item as Record<string, unknown>)) return true;
        }
      }
    }
  }
  return false;
}

/** Ensure rides collection has documents if starting from an empty local database. */
export async function getAuthoritativeRides() {
  let dbRides = await Ride.find()
    .select("slug name nameHi pricePaise thrill tint")
    .sort({ name: 1 })
    .lean();

  if (dbRides.length === 0) {
    await Ride.insertMany(
      defaultRides.map((r) => ({
        slug: r.slug,
        name: r.name,
        nameHi: r.nameHi,
        thrill: r.thrill,
        minAge: r.minAge,
        capacity: r.capacity,
        pricePaise: r.pricePaise,
        duration: r.duration,
        tagline: r.tagline,
        description: r.description,
        image: r.image,
        tint: r.tint,
      }))
    );
    dbRides = await Ride.find()
      .select("slug name nameHi pricePaise thrill tint")
      .sort({ name: 1 })
      .lean();
  }

  return dbRides.map((r) => ({
    slug: String(r.slug).toLowerCase(),
    name: String(r.name),
    nameHi: String(r.nameHi || ""),
    pricePaise: Number(r.pricePaise),
    thrill: String(r.thrill || ""),
    tint: String(r.tint || "#210C6D"),
  }));
}

/**
 * Compute authoritative counter line items & total ONLY from MongoDB `rides.pricePaise`.
 */
export async function priceCounterItems(rawItems: unknown): Promise<{
  items: PricedSaleItem[];
  totalPaise: number;
}> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error("Kam se kam ek ride chunein.");
  }

  const merged = new Map<string, number>();
  for (const entry of rawItems as RequestedTicketItem[]) {
    const slug =
      typeof entry?.rideSlug === "string"
        ? entry.rideSlug.trim().toLowerCase()
        : "";
    const qty = Number(entry?.quantity);
    if (!slug || !Number.isInteger(qty) || qty < 1 || qty > 100) {
      throw new Error("Galat ride ya quantity.");
    }
    merged.set(slug, (merged.get(slug) || 0) + qty);
  }

  const slugs = Array.from(merged.keys());
  const dbRides = await Ride.find({ slug: { $in: slugs } })
    .select("slug name pricePaise")
    .lean();

  const rideMap = new Map(
    dbRides.map((r) => [
      String(r.slug).toLowerCase(),
      {
        name: String(r.name),
        pricePaise: Number(r.pricePaise),
      },
    ])
  );

  const items: PricedSaleItem[] = [];
  let totalPaise = 0;

  for (const [slug, quantity] of merged.entries()) {
    const ride = rideMap.get(slug);
    if (!ride || !Number.isFinite(ride.pricePaise) || ride.pricePaise < 0) {
      throw new Error(`Ride nahi mili: ${slug}`);
    }
    const lineTotalPaise = ride.pricePaise * quantity;
    totalPaise += lineTotalPaise;
    items.push({
      rideSlug: slug,
      rideName: ride.name,
      quantity,
      unitPricePaise: ride.pricePaise,
      lineTotalPaise,
    });
  }

  if (totalPaise <= 0) {
    throw new Error("Total 0 se zyada hona chahiye.");
  }

  return { items, totalPaise };
}
