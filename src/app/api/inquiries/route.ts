import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import * as z from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import Inquiry from "@/models/Inquiry";
import { isRequestAdmin } from "@/lib/admin-auth";
import { getClientIp } from "@/lib/rate-limit";
import { checkMongoRateLimit } from "@/lib/login-rate-limit";

const createInquirySchema = z.object({
  name: z.string().trim().min(2, "Full name is required (min 2 characters)."),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{10,18}$/, "Please enter a valid phone number."),
  email: z.string().trim().email("Please enter a valid email address."),
  eventCity: z.string().trim().min(2, "Event location / city is required."),
  eventDate: z.string().trim().min(1, "Event date is required."),
  packageId: z.string().trim().min(1, "Enquiry category is required."),
  packageName: z.string().trim().min(1).optional(),
  notes: z.string().trim().max(3000).optional().default(""),
  source: z
    .enum(["homepage", "contact", "packages"])
    .optional()
    .default("homepage"),
});

function isEmailConfigured(): boolean {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });
}

async function sendOwnerNotification(inquiry: {
  id: string;
  name: string;
  phone: string;
  email: string;
  eventCity: string;
  eventDate: string;
  packageName: string;
  notes: string;
  source: string;
}) {
  if (!isEmailConfigured()) {
    console.warn(
      "[inquiries] Email notification skipped: EMAIL_USER or EMAIL_APP_PASSWORD environment variable is not set."
    );
    return { sent: false, reason: "missing_config" as const };
  }

  const recipient = process.env.ADMIN_EMAIL || process.env.EMAIL_USER!;
  const transporter = createTransporter();

  const safeName = escapeHtml(inquiry.name);
  const safePhone = escapeHtml(inquiry.phone);
  const safeEmail = escapeHtml(inquiry.email);
  const safeCity = escapeHtml(inquiry.eventCity);
  const safeDate = escapeHtml(inquiry.eventDate);
  const safeCategory = escapeHtml(inquiry.packageName);
  const safeSource = escapeHtml(inquiry.source);
  const safeNotes = escapeHtml(inquiry.notes || "No additional message provided.");
  const waDigits = inquiry.phone.replace(/\D/g, "");

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8" /></head>
    <body style="margin:0;padding:0;background:#070512;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:600px;margin:28px auto;background:#12072E;border-radius:16px;overflow:hidden;border:1px solid rgba(238,167,39,0.28);">
        <div style="background:linear-gradient(135deg,#1E0C54,#0B061C);padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.08);">
          <p style="margin:0 0 6px;color:#EEA727;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">Naaz Amusement · Admin Alert</p>
          <h1 style="color:#FFFFFF;font-size:22px;margin:0;letter-spacing:1px;">New Business Enquiry Received</h1>
        </div>
        <div style="padding:28px;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:8px 0 2px;text-transform:uppercase;letter-spacing:1px;">Customer Name</td></tr>
            <tr><td style="color:#FFFFFF;font-size:15px;font-weight:bold;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">${safeName}</td></tr>

            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:12px 0 2px;text-transform:uppercase;letter-spacing:1px;">Phone Number</td></tr>
            <tr><td style="color:#EEA727;font-size:15px;font-weight:bold;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">${safePhone}</td></tr>

            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:12px 0 2px;text-transform:uppercase;letter-spacing:1px;">Email Address</td></tr>
            <tr><td style="color:#FFFFFF;font-size:14px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">${safeEmail}</td></tr>

            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:12px 0 2px;text-transform:uppercase;letter-spacing:1px;">Enquiry / Ride Category</td></tr>
            <tr><td style="color:#F5C451;font-size:15px;font-weight:bold;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">${safeCategory}</td></tr>

            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:12px 0 2px;text-transform:uppercase;letter-spacing:1px;">Event Location</td></tr>
            <tr><td style="color:#FFFFFF;font-size:14px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">${safeCity}</td></tr>

            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:12px 0 2px;text-transform:uppercase;letter-spacing:1px;">Event Date</td></tr>
            <tr><td style="color:#FFFFFF;font-size:14px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.06);">${safeDate}</td></tr>

            <tr><td style="color:rgba(255,255,255,0.5);font-size:11px;padding:12px 0 2px;text-transform:uppercase;letter-spacing:1px;">Customer Message</td></tr>
            <tr><td style="color:rgba(255,255,255,0.85);font-size:14px;line-height:1.5;padding-bottom:16px;">${safeNotes}</td></tr>
          </table>

          <div style="margin-top:18px;">
            <a href="https://wa.me/${waDigits}"
               style="display:inline-block;background:#EEA727;color:#0B061C;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold;font-size:13px;margin-right:10px;">
              Message on WhatsApp
            </a>
            <a href="tel:${safePhone}"
               style="display:inline-block;background:rgba(255,255,255,0.08);color:#FFFFFF;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold;font-size:13px;border:1px solid rgba(255,255,255,0.18);">
              Call Customer
            </a>
          </div>
        </div>
        <div style="padding:14px 28px;border-top:1px solid rgba(255,255,255,0.08);text-align:center;color:rgba(255,255,255,0.45);font-size:11px;">
          Enquiry ID: ${escapeHtml(inquiry.id)} · Source: ${safeSource}
        </div>
      </div>
    </body>
    </html>
  `;

  await transporter.sendMail({
    from: `"Naaz Amusement Enquiries" <${process.env.EMAIL_USER}>`,
    to: recipient,
    replyTo: inquiry.email,
    subject: `New Business Enquiry: ${inquiry.packageName} — ${inquiry.name} (${inquiry.eventCity})`,
    html,
  });

  return { sent: true as const };
}

// ─── GET all inquiries (Admin only) ───────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const isAdmin = await isRequestAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const inquiries = await Inquiry.find().sort({ createdAt: -1 }).lean();

    // Normalize legacy "Closed" records safely to "Completed" in API responses
    const normalized = inquiries.map((inq) => ({
      ...inq,
      status: inq.status === "Closed" ? "Completed" : inq.status,
    }));

    return NextResponse.json(normalized, {
      headers: {
        "X-Email-Configured": String(isEmailConfigured()),
      },
    });
  } catch (error: unknown) {
    console.error("Inquiries GET error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch inquiries";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── POST new inquiry (Public) ────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rateGate = await checkMongoRateLimit(
      `inquiry:ip:${clientIp}`,
      5,
      60 * 60 * 1000
    );
    if (!rateGate.allowed) {
      return NextResponse.json(
        {
          error:
            "Bahut zyada enquiry bheji ja chuki hain. 1 ghante baad dobara try karein.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateGate.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    // Silent honeypot trap for automated spam bots
    const hpValue =
      (rawBody as Record<string, unknown>).website ??
      (rawBody as Record<string, unknown>)._hp;
    if (typeof hpValue === "string" && hpValue.trim().length > 0) {
      return NextResponse.json(
        { success: true, id: `inq_${Date.now()}` },
        { status: 201 }
      );
    }

    const parsed = createInquirySchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Invalid enquiry details";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const data = parsed.data;
    const packageName = data.packageName || data.packageId;

    await connectToDatabase();

    // Prevent accidental rapid duplicate submissions within 60 seconds
    const recentCutoff = new Date(Date.now() - 60_000);
    const existingDuplicate = await Inquiry.findOne({
      email: data.email.toLowerCase(),
      phone: data.phone,
      packageId: data.packageId,
      eventDate: data.eventDate,
      createdAt: { $gte: recentCutoff },
    }).lean();

    if (existingDuplicate) {
      return NextResponse.json(
        {
          success: true,
          id: existingDuplicate.id,
          duplicatePrevented: true,
        },
        { status: 200 }
      );
    }

    const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const inquiry = await Inquiry.create({
      id,
      name: data.name,
      phone: data.phone,
      email: data.email.toLowerCase(),
      eventCity: data.eventCity,
      eventDate: data.eventDate,
      packageId: data.packageId,
      packageName,
      notes: data.notes,
      adminNotes: "",
      source: data.source,
      status: "New",
    });

    let emailWarning: string | undefined;
    try {
      const emailResult = await sendOwnerNotification({
        id: inquiry.id,
        name: inquiry.name,
        phone: inquiry.phone,
        email: inquiry.email,
        eventCity: inquiry.eventCity,
        eventDate: inquiry.eventDate,
        packageName: inquiry.packageName,
        notes: inquiry.notes,
        source: inquiry.source,
      });
      if (
        !emailResult.sent &&
        process.env.NODE_ENV !== "production"
      ) {
        emailWarning =
          "Email notification not sent: EMAIL_USER and EMAIL_APP_PASSWORD are not configured in .env.local.";
      }
    } catch (emailErr) {
      console.error("Owner email failed:", emailErr);
      if (process.env.NODE_ENV !== "production") {
        emailWarning = "Email notification failed to send (see server logs).";
      }
    }

    return NextResponse.json(
      {
        success: true,
        id: inquiry.id,
        ...(emailWarning ? { emailWarning } : {}),
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Inquiry POST error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to submit inquiry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
