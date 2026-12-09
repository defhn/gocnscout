import { NextResponse } from "next/server";
import {
  freeQueueSchema,
  normalizeWebsiteDomain,
  SUPPLIER_PRIVACY_POLICY_VERSION,
} from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";
import { sendListingSubmittedAdminEmail } from "@/server/listings/email";
import { hashClientIp } from "@/server/listings/repository";

export async function POST(request: Request) {
  try {
    const ip = clientIp(request);
    const limit = rateLimit(`listing-free-queue:${ip}`, 5, 1000 * 60 * 30);
    if (!limit.ok) {
      return NextResponse.json({ error: "Too many submissions. Please try again later." }, { status: 429 });
    }

    const body = await request.json();
    const parsed = freeQueueSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Please check all required fields.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const data = parsed.data;
    const startedAtMs = Number(data.startedAt || 0);
    if (
      (data.website && data.website.trim().length > 0) ||
      (Number.isFinite(startedAtMs) && startedAtMs > 0 && Date.now() - startedAtMs < 2000)
    ) {
      return NextResponse.json({ ok: true, id: "queued" }, { status: 201 });
    }

    const usccDecoded = decodeChineseUscc(data.uscc);
    const { url: normalizedWebsite, domain: websiteDomain } = normalizeWebsiteDomain(data.officialWebsiteUrl);

    const created = await prisma.supplierListingOrder.create({
      data: {
        tier: "FREE_QUEUE",
        status: "FREE_QUEUED",
        amountUsdCents: 0,
        billingEmail: data.billingEmail,
        companyNameCn: data.companyNameCn,
        companyNameEn: data.companyNameEn,
        uscc: usccDecoded.normalized,
        usccChecksumValid: usccDecoded.overallValid,
        officialWebsiteUrl: normalizedWebsite,
        websiteDomain,
        city: data.city,
        province: data.province || usccDecoded.region?.provinceEn || null,
        industryName: data.industryName,
        mainProductsText: data.mainProductsText || null,
        companyAuthConfirmed: true,
        privacyPolicyAccepted: true,
        privacyPolicyVersion: SUPPLIER_PRIVACY_POLICY_VERSION,
        contactDisplayConsent: false,
        consentIpHash: hashClientIp(ip),
        submittedAt: new Date(),
      },
      select: { id: true, status: true },
    });

    await sendListingSubmittedAdminEmail({
      orderId: created.id,
      tier: "FREE_QUEUE",
      companyNameEn: data.companyNameEn,
      companyNameCn: data.companyNameCn,
      uscc: usccDecoded.normalized,
      websiteUrl: normalizedWebsite || data.officialWebsiteUrl,
      contactConsent: false,
    });

    return NextResponse.json({ ok: true, id: created.id, status: created.status }, { status: 201 });
  } catch (error) {
    console.error("[listings/free-queue] failed:", error);
    return NextResponse.json({ error: "Unable to submit free editorial queue request." }, { status: 500 });
  }
}
