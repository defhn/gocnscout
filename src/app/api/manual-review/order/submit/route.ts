import { NextResponse } from "next/server";
import { z } from "zod";
import { getQuickCheckPackage } from "@/config/manual-review";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { formatUsd } from "@/lib/utils";
import { sendTransactionalEmail } from "@/server/email";
import { stripe } from "@/server/stripe";

const submitSchema = z.object({
  sessionId: z.string().min(5).max(200),
  name: z.string().min(1).max(120),
  email: z.string().email().max(180),
  supplierTarget: z.string().max(500).optional().or(z.literal("")),
  supplierTarget2: z.string().max(500).optional().or(z.literal("")),
  supplierTarget3: z.string().max(500).optional().or(z.literal("")),
  supplierTarget4: z.string().max(500).optional().or(z.literal("")),
  supplierTarget5: z.string().max(500).optional().or(z.literal("")),
  notes: z.string().max(3000).optional(),
});

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function POST(request: Request) {
  const form = await request.formData();
  const entries = Object.fromEntries(form.entries());
  const parsed = submitSchema.safeParse(entries);

  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill in your name and delivery email." }, { status: 400 });
  }

  const {
    sessionId,
    name,
    email,
    supplierTarget,
    supplierTarget2,
    supplierTarget3,
    supplierTarget4,
    supplierTarget5,
    notes,
  } = parsed.data;
  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "Invalid Stripe checkout session." }, { status: 400 });
  }

  let session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch {
    return NextResponse.json({ error: "Could not verify payment session." }, { status: 404 });
  }

  if (session.payment_status !== "paid" || session.metadata?.kind !== "QUICK_CHECK") {
    return NextResponse.json({ error: "Payment is not completed for this order." }, { status: 403 });
  }

  const pkg = getQuickCheckPackage(session.metadata?.quickPackageCode || "");
  if (!pkg) {
    return NextResponse.json({ error: "Unknown quick-check package." }, { status: 404 });
  }

  const supplierCount = Number.parseInt(session.metadata?.supplierCount || "1", 10) || 1;
  const targets = [supplierTarget, supplierTarget2, supplierTarget3, supplierTarget4, supplierTarget5]
    .map((v) => (v || "").trim())
    .filter(Boolean);
  const targetSummary = targets.length > 0 ? targets.join(" | ") : "To be provided via email/WhatsApp";
  const targetLines = targets.length > 0 ? targets.map((t, i) => `Supplier #${i + 1}: ${t}`).join("\n") : "Not provided yet (buyer will send via email/WhatsApp)";

  const paidAmount = formatUsd(session.amount_total ?? pkg.amountUsdCents);
  const fullMessage = [
    `[PAID ORDER — ${pkg.name} (${supplierCount} ${supplierCount === 1 ? "Supplier" : "Suppliers"} · ${paidAmount})]`,
    `Stripe Session: ${session.id}`,
    `Target Suppliers:\n${targetLines}`,
    notes ? `Notes / Specific Concerns:\n${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  await prisma.inquiry.create({
    data: {
      type: `PAID_${pkg.code}`,
      name,
      email,
      companyName: targetSummary.slice(0, 180),
      message: fullMessage,
    },
  });

  if (env.BREVO_API_KEY && env.SUPPORT_EMAIL) {
    await sendTransactionalEmail({
      to: env.SUPPORT_EMAIL,
      subject: `[PAID ${paidAmount}] ${pkg.name} (${supplierCount}x) — ${targetSummary.slice(0, 60)}`,
      html: [
        `<h2>Paid ${escapeHtml(pkg.name)} Order (${supplierCount} ${supplierCount === 1 ? "Supplier" : "Suppliers"} · ${escapeHtml(paidAmount)})</h2>`,
        `<p><strong>Stripe Session:</strong> ${escapeHtml(session.id)}</p>`,
        `<p><strong>Customer Name:</strong> ${escapeHtml(name)}</p>`,
        `<p><strong>Delivery Email:</strong> ${escapeHtml(email)}</p>`,
        `<p><strong>Target Suppliers:</strong></p><pre style="white-space:pre-wrap;font-family:sans-serif;">${escapeHtml(targetLines)}</pre>`,
        notes ? `<p><strong>Notes:</strong></p><pre style="white-space:pre-wrap;font-family:sans-serif;">${escapeHtml(notes)}</pre>` : "",
      ].join(""),
    }).catch((err) => {
      console.error("[quick-check] Failed to send paid order email:", err);
    });
  }

  const redirectUrl = new URL(`/manual-review/order?session_id=${encodeURIComponent(sessionId)}&submitted=1`, request.url);
  return NextResponse.redirect(redirectUrl, 303);
}
