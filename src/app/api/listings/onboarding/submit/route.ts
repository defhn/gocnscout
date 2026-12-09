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
import { captureServerEvent } from "@/server/analytics/posthog";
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

    // L1 Identity Lock: once a listing has been approved/published, merchants CANNOT self-modify
    // legal entity names, USCC, official website domain, province/city, or industry.
    // L2 changes (bio, products, photos, certifications) re-enter SUBMITTED queue for admin re-review
    // without overwriting the live public page until approved again.
    const isIdentityLocked = Boolean(order.publishedAt);
    const effectiveCompanyNameCn = isIdentityLocked && order.companyNameCn ? order.companyNameCn : data.companyNameCn;
    const effectiveCompanyNameEn = isIdentityLocked && order.companyNameEn ? order.companyNameEn : data.companyNameEn;
    const effectiveUscc = isIdentityLocked && order.uscc ? order.uscc : usccDecoded.normalized;
    const effectiveUsccValid = isIdentityLocked && order.uscc ? order.usccChecksumValid : usccDecoded.overallValid;
    const effectiveWebsiteUrl = isIdentityLocked && order.officialWebsiteUrl ? order.officialWebsiteUrl : normalizedWebsite;
    const effectiveWebsiteDomain = isIdentityLocked && order.websiteDomain ? order.websiteDomain : websiteDomain;
    const effectiveProvince = isIdentityLocked && order.province ? order.province : data.province;
    const effectiveCity = isIdentityLocked && order.city ? order.city : data.city;
    const effectiveIndustryName = isIdentityLocked && order.industryName ? order.industryName : data.industryName;

    const firstLicenseKey =
      data.verificationDocs.find((doc) => doc.kind === "license")?.key ||
      data.licensePrivateFileKey ||
      order.licensePrivateFileKey;

    const updated = await prisma.supplierListingOrder.update({
      where: { id: order.id },
      data: {
        status: "SUBMITTED",
        companyNameCn: effectiveCompanyNameCn,
        companyNameEn: effectiveCompanyNameEn,
        uscc: effectiveUscc,
        usccChecksumValid: effectiveUsccValid,
        officialWebsiteUrl: effectiveWebsiteUrl,
        websiteDomain: effectiveWebsiteDomain,
        province: effectiveProvince,
        city: effectiveCity,
        registeredAddressEn: data.registeredAddressEn || null,
        industryName: effectiveIndustryName,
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
        licensePrivateFileKey: firstLicenseKey,
        verificationDocsJson: data.verificationDocs.slice(0, 8) as unknown as Prisma.InputJsonValue,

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
        submittedAt: now,
      },
      select: { id: true, status: true, tier: true },
    });

    await sendListingSubmittedAdminEmail({
      orderId: updated.id,
      tier: isIdentityLocked ? `${updated.tier} (L2 RE-REVIEW)` : updated.tier,
      companyNameEn: effectiveCompanyNameEn,
      companyNameCn: effectiveCompanyNameCn,
      uscc: effectiveUscc,
      websiteUrl: effectiveWebsiteUrl || data.officialWebsiteUrl,
      contactConsent: contactDisplayConsent,
    });

    await captureServerEvent({
      distinctId: order.billingEmail || updated.id,
      event: "supplier_listing_profile_submitted",
      properties: {
        order_id: updated.id,
        tier: updated.tier,
        contact_consent: contactDisplayConsent,
        is_re_review: isIdentityLocked,
        verification_docs_count: data.verificationDocs.length,
      },
    });

    return NextResponse.json(
      { ok: true, id: updated.id, status: updated.status, isReReview: isIdentityLocked },
      { status: 200 },
    );
  } catch (error) {
    console.error("[listings/onboarding/submit] failed:", error);
    return NextResponse.json({ error: "Unable to save company profile submission." }, { status: 500 });
  }
}
