import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import {
  hasAnyPublicContact,
  normalizeWebsiteDomain,
  onboardingSubmitSchema,
  SUPPLIER_PRIVACY_POLICY_VERSION,
} from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";
import { sendListingSubmittedAdminEmail } from "@/server/listings/email";
import { findListingOrderByAccess, hashClientIp } from "@/server/listings/repository";

export async function POST(request: Request) {
  try {
    const ip = clientIp(request);
    const limit = rateLimit(`listing-submit:${ip}`, 15, 1000 * 60 * 15);
    if (!limit.ok) {
      return NextResponse.json({ error: "Too many submissions. Please wait a moment." }, { status: 429 });
    }

    const body = await request.json();
    const parsed = onboardingSubmitSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Please complete all required fields.";
      return NextResponse.json({ error: firstIssue, issues: parsed.error.issues }, { status: 400 });
    }

    const data = parsed.data;
    const order = await findListingOrderByAccess({
      sessionId: data.sessionId,
      manageToken: data.manageToken,
    });

    if (!order || !order.paidAt) {
      return NextResponse.json({ error: "Paid listing order not found or payment not confirmed." }, { status: 403 });
    }

    const usccDecoded = decodeChineseUscc(data.uscc);
    const { url: normalizedWebsite, domain: websiteDomain } = normalizeWebsiteDomain(data.officialWebsiteUrl);

    const anyContact = hasAnyPublicContact(data);
    const contactDisplayConsent = anyContact && Boolean(data.contactDisplayConsent);
    const now = new Date();
    const isProfileTier = order.tier === "VERIFIED_PROFILE";

    const updated = await prisma.supplierListingOrder.update({
      where: { id: order.id },
      data: {
        status: order.status === "APPROVED" ? "APPROVED" : "SUBMITTED",
        companyNameCn: data.companyNameCn,
        companyNameEn: data.companyNameEn,
        uscc: usccDecoded.normalized,
        usccChecksumValid: usccDecoded.overallValid,
        officialWebsiteUrl: normalizedWebsite,
        websiteDomain,
        province: data.province,
        city: data.city,
        registeredAddressEn: data.registeredAddressEn || null,
        industryName: data.industryName,
        companyTypeEn: data.companyTypeEn || null,
        companySizeEn: data.companySizeEn || null,
        foundedYear: data.foundedYear ?? null,
        registeredCapital: data.registeredCapital || null,
        tradeModes: data.tradeModes,
        mainProductsText: data.mainProductsText,
        productKeywordsEn: data.productKeywordsEn,
        companyBioEn: data.companyBioEn || null,
        exportMarkets: data.exportMarkets,
        certifications: data.certifications,
        logoUrl: isProfileTier ? data.logoUrl || null : null,
        factoryImagesJson: isProfileTier
          ? (data.factoryImages.slice(0, 10) as unknown as Prisma.InputJsonValue)
          : undefined,
        featuredProductsJson: isProfileTier
          ? (data.featuredProducts.slice(0, 10) as unknown as Prisma.InputJsonValue)
          : undefined,
        licensePrivateFileKey: data.licensePrivateFileKey || order.licensePrivateFileKey,

        // Opt-in public business contact (all null if not consented)
        publicContactLabel: contactDisplayConsent ? data.publicContactLabel || null : null,
        publicContactRole: contactDisplayConsent ? data.publicContactRole || null : null,
        publicSalesEmail: contactDisplayConsent ? data.publicSalesEmail || null : null,
        publicPhone: contactDisplayConsent ? data.publicPhone || null : null,
        publicWhatsapp: contactDisplayConsent ? data.publicWhatsapp || null : null,

        companyAuthConfirmed: true,
        privacyPolicyAccepted: true,
        privacyPolicyVersion: SUPPLIER_PRIVACY_POLICY_VERSION,
        contactDisplayConsent,
        contactConsentAt: contactDisplayConsent ? now : null,
        contactWithdrawnAt: contactDisplayConsent ? null : order.contactWithdrawnAt,
        consentIpHash: hashClientIp(ip),
        submittedAt: order.submittedAt || now,
      },
      select: { id: true, status: true, tier: true },
    });

    await sendListingSubmittedAdminEmail({
      orderId: updated.id,
      tier: updated.tier,
      companyNameEn: data.companyNameEn,
      companyNameCn: data.companyNameCn,
      uscc: usccDecoded.normalized,
      websiteUrl: normalizedWebsite || data.officialWebsiteUrl,
      contactConsent: contactDisplayConsent,
    });

    return NextResponse.json({ ok: true, id: updated.id, status: updated.status }, { status: 200 });
  } catch (error) {
    console.error("[listings/onboarding/submit] failed:", error);
    return NextResponse.json({ error: "Unable to save company profile submission." }, { status: 500 });
  }
}
