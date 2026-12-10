import { randomBytes } from "crypto";
import QRCode from "qrcode";
import Booking from "@/models/Booking";
import Ride from "@/models/Ride";
import { rideBySlug } from "@/lib/rides";

export type PassItemInput = {
  rideSlug: string;
  total: number;
};

/** Generate an unguessable 192-bit (>= 128-bit) hex pass token. */
export function generatePassToken(): string {
  return randomBytes(24).toString("hex");
}

/** Resolve a ride display name from MongoDB Ride collection with static fallback. */
export async function resolveRideName(rideSlug: string): Promise<string> {
  const slug = rideSlug.trim().toLowerCase();
  try {
    const dbRide = (await Ride.findOne({ slug }).select("name").lean()) as {
      name?: string;
    } | null;
    if (dbRide?.name) return dbRide.name;
  } catch {
    // fallback to static catalog below
  }
  return rideBySlug(slug)?.name || slug;
}

/**
 * Create a multi-ride pass stored in the Booking collection, reusing existing Booking + QR generation.
 */
export async function createRidePass(input: {
  source: "online" | "counter" | "admin";
  items: PassItemInput[];
  totalPrice?: number;
  paymentMode?: "online" | "cash" | "upi" | "free";
  counterStaffId?: string | null;
  shiftId?: string | null;
  saleId?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  locationId?: string;
  expiresAt?: Date | null;
  status?: "Confirmed" | "Pending";
  generateQr?: boolean;
}) {
  const passToken = generatePassToken();
  const id = `PASS_${Date.now().toString(36).toUpperCase()}_${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  const normalizedItems = input.items.map((item) => ({
    rideSlug: item.rideSlug.trim().toLowerCase(),
    total: item.total,
    used: 0,
  }));

  const tickets = normalizedItems.map((item) => ({
    rideSlug: item.rideSlug,
    quantity: item.total,
    pricePaise: 0,
  }));

  const qrCode = input.generateQr
    ? await QRCode.toDataURL(passToken, {
        errorCorrectionLevel: "M",
        width: 300,
        margin: 2,
      })
    : null;

  const doc = await Booking.create({
    id,
    date: new Date(),
    locationId: input.locationId,
    tickets,
    totalPrice: input.totalPrice ?? 0,
    status: input.status ?? "Confirmed",
    passToken,
    source: input.source,
    paymentMode: input.paymentMode ?? (input.source === "online" ? "online" : "cash"),
    counterStaffId: input.counterStaffId ?? null,
    shiftId: input.shiftId ?? null,
    saleId: input.saleId ?? null,
    razorpayOrderId: input.razorpayOrderId ?? null,
    razorpayPaymentId: input.razorpayPaymentId ?? null,
    items: normalizedItems,
    expiresAt: input.expiresAt ?? null,
    userName:
      input.userName ||
      (input.source === "counter"
        ? "Counter Guest"
        : input.source === "admin"
        ? "Complimentary Guest"
        : "Guest"),
    userEmail:
      input.userEmail ||
      (input.source === "online"
        ? "guest@naazamusement.local"
        : "counter@naazamusement.local"),
    userPhone: input.userPhone || "0000000000",
    qrCode,
  });

  return doc;
}
