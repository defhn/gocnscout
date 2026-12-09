import { createHash, randomBytes } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import type { Prisma, SupplierListingTier } from "@/generated/prisma/client";
import {
  getPaidListingPlan,
  hasAnyPublicContact,
  normalizeWebsiteDomain,
  SUPPLIER_PRIVACY_POLICY_VERSION,
} from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";
import { slugify } from "@/lib/utils";
import { sendListingPaidOnboardingEmail } from "@/server/listings/email";
import { stripe } from "@/server/stripe";

export function hashSecretToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function generateManageToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(24).toString("base64url");
  return { rawToken, tokenHash: hashSecretToken(rawToken) };
}

export function hashClientIp(ip?: string | null): string | null {
  if (!ip) return null;
  return createHash("sha256").update(`gocnscout-consent:${ip}`).digest("hex");
}

export async function createPaidListingDraftOrder(input: {
  tier: "VERIFIED_STANDARD" | "VERIFIED_PROFILE";
  amountUsdCents: number;
}) {
  return prisma.supplierListingOrder.create({
    data: {
      tier: input.tier,
      status: "CHECKOUT_CREATED",
      amountUsdCents: input.amountUsdCents,
      currency: "usd",
      billingInterval: "YEAR",
      privacyPolicyVersion: SUPPLIER_PRIVACY_POLICY_VERSION,
    },
  });
}

export async function attachListingCheckoutSession(orderId: string, checkoutSessionId: string) {
  return prisma.supplierListingOrder.update({
    where: { id: orderId },
    data: { stripeCheckoutSession: checkoutSessionId },
  });
}

export async function markListingOrderPaid(input: {
  orderId?: string;
  checkoutSessionId: string;
  paymentIntent?: string;
  customerId?: string;
  billingEmail?: string | null;
  billingName?: string | null;
  amountUsdCents?: number | null;
}) {
  const existing = input.orderId
    ? await prisma.supplierListingOrder.findUnique({ where: { id: input.orderId } })
    : await prisma.supplierListingOrder.findUnique({
        where: { stripeCheckoutSession: input.checkoutSessionId },
      });

  if (!existing) return null;

  // Idempotent: if already paid/submitted/approved, don't reset status or overwrite token
  if (existing.paidAt && existing.manageTokenHash) {
    return { order: existing, rawManageToken: null, alreadyPaid: true };
  }

  const { rawToken, tokenHash } = generateManageToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  const updated = await prisma.supplierListingOrder.update({
    where: { id: existing.id },
    data: {
      status: existing.status === "CHECKOUT_CREATED" ? "PAID_PENDING_INTAKE" : existing.status,
      stripeCheckoutSession: input.checkoutSessionId,
      stripePaymentIntent: input.paymentIntent || existing.stripePaymentIntent,
      stripeCustomerId: input.customerId || existing.stripeCustomerId,
      billingEmail: input.billingEmail || existing.billingEmail,
      billingName: input.billingName || existing.billingName,
      amountUsdCents: input.amountUsdCents ?? existing.amountUsdCents,
      paidAt: existing.paidAt || now,
      expiresAt: existing.expiresAt || expiresAt,
      manageTokenHash: existing.manageTokenHash || tokenHash,
    },
  });

  return { order: updated, rawManageToken: existing.manageTokenHash ? null : rawToken, alreadyPaid: false };
}

export async function ensurePaidOrderFromStripeSession(sessionId: string) {
  if (!sessionId || !sessionId.startsWith("cs_")) return null;

  const existing = await prisma.supplierListingOrder.findUnique({
    where: { stripeCheckoutSession: sessionId },
  });

  if (existing && existing.paidAt) {
    return existing;
  }

  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid" || session.metadata?.kind !== "SUPPLIER_LISTING") {
      return null;
    }

    const tierCode = session.metadata?.tier || "";
    const plan = getPaidListingPlan(tierCode);
    if (!plan) return null;

    const orderId = session.metadata?.listingOrderId || existing?.id;
    if (orderId) {
      const marked = await markListingOrderPaid({
        orderId,
        checkoutSessionId: session.id,
        paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : undefined,
        customerId: typeof session.customer === "string" ? session.customer : undefined,
        billingEmail: session.customer_details?.email,
        billingName: session.customer_details?.name,
        amountUsdCents: session.amount_total ?? plan.amountUsdCents,
      });
      if (marked && !marked.alreadyPaid && marked.order.billingEmail) {
        await sendListingPaidOnboardingEmail({
          to: marked.order.billingEmail,
          planName: plan.name,
          amountUsdCents: marked.order.amountUsdCents,
          sessionId: session.id,
          rawManageToken: marked.rawManageToken,
        });
      }
      return marked?.order ?? null;
    }

    // Fallback if order row was somehow missing
    const { tokenHash } = generateManageToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    return prisma.supplierListingOrder.create({
      data: {
        tier: tierCode as SupplierListingTier,
        status: "PAID_PENDING_INTAKE",
        amountUsdCents: session.amount_total ?? plan.amountUsdCents,
        stripeCheckoutSession: session.id,
        stripePaymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : undefined,
        stripeCustomerId: typeof session.customer === "string" ? session.customer : undefined,
        billingEmail: session.customer_details?.email,
        billingName: session.customer_details?.name,
        paidAt: now,
        expiresAt,
        manageTokenHash: tokenHash,
        privacyPolicyVersion: SUPPLIER_PRIVACY_POLICY_VERSION,
      },
    });
  } catch {
    return null;
  }
}

export async function findListingOrderByAccess(input: { sessionId?: string | null; manageToken?: string | null }) {
  if (input.manageToken) {
    const byToken = await prisma.supplierListingOrder.findUnique({
      where: { manageTokenHash: hashSecretToken(input.manageToken) },
      include: { supplier: { select: { id: true, slug: true, exhibitorName: true, listingTier: true } } },
    });
    if (byToken) return byToken;
  }

  if (input.sessionId && input.sessionId.startsWith("cs_")) {
    const ensured = await ensurePaidOrderFromStripeSession(input.sessionId);
    if (!ensured) return null;
    return prisma.supplierListingOrder.findUnique({
      where: { id: ensured.id },
      include: { supplier: { select: { id: true, slug: true, exhibitorName: true, listingTier: true } } },
    });
  }

  return null;
}

export async function findCandidateSuppliersForOrder(order: {
  companyNameCn?: string | null;
  companyNameEn?: string | null;
  websiteDomain?: string | null;
}) {
  const orConditions: Prisma.SupplierWhereInput[] = [];
  if (order.websiteDomain) {
    orConditions.push({ websiteDomain: { equals: order.websiteDomain, mode: "insensitive" } });
    orConditions.push({ websiteUrl: { contains: order.websiteDomain, mode: "insensitive" } });
  }
  if (order.companyNameCn) {
    orConditions.push({ exhibitorNameCn: { contains: order.companyNameCn, mode: "insensitive" } });
    orConditions.push({ exhibitorName: { contains: order.companyNameCn, mode: "insensitive" } });
  }
  if (order.companyNameEn) {
    orConditions.push({ exhibitorNameEn: { contains: order.companyNameEn, mode: "insensitive" } });
    orConditions.push({ exhibitorName: { contains: order.companyNameEn, mode: "insensitive" } });
  }

  if (orConditions.length === 0) return [];

  return prisma.supplier.findMany({
    where: { OR: orConditions },
    select: {
      id: true,
      slug: true,
      exhibitorName: true,
      exhibitorNameCn: true,
      exhibitorNameEn: true,
      city: true,
      province: true,
      industryName: true,
      websiteUrl: true,
      listingTier: true,
    },
    take: 8,
  });
}

async function resolveUniqueSupplierSlug(baseName: string, city?: string | null, excludeId?: string) {
  const base = slugify([baseName, city].filter(Boolean).join(" ")) || `manufacturer-${Date.now()}`;
  let candidate = base;
  for (let i = 0; i < 10; i++) {
    const existing = await prisma.supplier.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${i + 2}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export function revalidateListingPublicCaches(input: {
  slug?: string | null;
  citySlug?: string | null;
  industrySlug?: string | null;
}) {
  try {
    revalidateTag("public-suppliers", "max");
    revalidateTag("public-directories", "max");
    revalidateTag("public-sitemap", "max");
    revalidatePath("/sitemap.xml");
    revalidatePath("/database");
    revalidatePath("/cities");
    revalidatePath("/industries");
    if (input.slug) {
      revalidatePath(`/manufacturers/${input.slug}`);
      revalidatePath(`/suppliers/${input.slug}`);
    }
    if (input.citySlug) {
      revalidatePath(`/cities/${input.citySlug}`);
    }
    if (input.industrySlug) {
      revalidatePath(`/industries/${input.industrySlug}`);
    }
  } catch (error) {
    console.error("[listings] cache revalidation warning:", error);
  }
}

export async function approveListingOrderAndSyncSupplier(input: {
  orderId: string;
  reviewerId: string;
  existingSupplierId?: string;
  certificationsVerified?: boolean;
  isFeatured?: boolean;
  reviewNotes?: string;
  customSlug?: string;
  seoTitle?: string;
  seoDescription?: string;
}) {
  const order = await prisma.supplierListingOrder.findUnique({
    where: { id: input.orderId },
  });
  if (!order) {
    throw new Error("Listing order not found");
  }
  if (!order.companyNameEn || !order.industryName) {
    throw new Error("Listing order is missing required company name or industry");
  }

  const now = new Date();
  const expiresAt = order.expiresAt || new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const { url: normalizedWebsite, domain: websiteDomain } = normalizeWebsiteDomain(order.officialWebsiteUrl);
  const usccDecoded = order.uscc ? decodeChineseUscc(order.uscc) : null;
  const usccLast4 = usccDecoded?.normalized ? usccDecoded.normalized.slice(-4) : null;

  // Resolve matching CityPage & IndustryPage slugs if present in DB
  const [matchedIndustry, matchedCity] = await Promise.all([
    prisma.industryPage.findFirst({
      where: {
        OR: [
          { industryName: { equals: order.industryName, mode: "insensitive" } },
          { industryNameEn: { equals: order.industryName, mode: "insensitive" } },
          ...(order.industrySlug ? [{ slug: order.industrySlug }] : []),
        ],
      },
      select: { slug: true, industryName: true },
    }),
    order.city
      ? prisma.cityPage.findFirst({
          where: {
            OR: [
              { city: { equals: order.city, mode: "insensitive" } },
              { cityEn: { equals: order.city, mode: "insensitive" } },
              ...(order.citySlug ? [{ slug: order.citySlug }] : []),
            ],
          },
          select: { slug: true, city: true, province: true },
        })
      : Promise.resolve(null),
  ]);

  const effectiveIndustryName = matchedIndustry?.industryName || order.industryName;
  const effectiveIndustrySlug = matchedIndustry?.slug || order.industrySlug || slugify(effectiveIndustryName);
  const effectiveCity = matchedCity?.city || order.city || null;
  const effectiveProvince = matchedCity?.province || order.province || null;
  const effectiveCitySlug = matchedCity?.slug || order.citySlug || (effectiveCity ? slugify(effectiveCity) : null);

  const allowContact =
    Boolean(order.contactDisplayConsent) &&
    hasAnyPublicContact({
      publicContactLabel: order.publicContactLabel,
      publicContactRole: order.publicContactRole,
      publicSalesEmail: order.publicSalesEmail,
      publicPhone: order.publicPhone,
      publicWhatsapp: order.publicWhatsapp,
    });

  const targetSupplierId = input.existingSupplierId || order.supplierId || undefined;
  const finalSlug = input.customSlug
    ? slugify(input.customSlug)
    : targetSupplierId
      ? (await prisma.supplier.findUnique({ where: { id: targetSupplierId }, select: { slug: true } }))?.slug ||
        (await resolveUniqueSupplierSlug(order.companyNameEn, effectiveCity, targetSupplierId))
      : await resolveUniqueSupplierSlug(order.companyNameEn, effectiveCity);

  const supplierPayload = {
    industryName: effectiveIndustryName,
    industryNameEn: effectiveIndustryName,
    industrySlug: effectiveIndustrySlug,
    exhibitorName: order.companyNameEn,
    exhibitorNameCn: order.companyNameCn || undefined,
    exhibitorNameEn: order.companyNameEn,
    province: effectiveProvince,
    provinceEn: effectiveProvince,
    city: effectiveCity,
    cityEn: effectiveCity,
    citySlug: effectiveCitySlug,
    websiteUrl: normalizedWebsite,
    websiteDomain,
    websiteStatus: normalizedWebsite ? "ACTIVE" : undefined,
    publicAddress: order.registeredAddressEn || undefined,
    productsText: order.mainProductsText || undefined,
    productsTextEn: order.mainProductsText || undefined,
    keywordsText: order.productKeywordsEn.length > 0 ? order.productKeywordsEn.join(", ") : undefined,
    keywordsTextEn: order.productKeywordsEn.length > 0 ? order.productKeywordsEn.join(", ") : undefined,
    productKeywordsEn: order.productKeywordsEn,
    foundedYear: order.foundedYear ?? undefined,
    registeredCapital: order.registeredCapital || undefined,
    companySize: order.companySizeEn || undefined,
    companySizeEn: order.companySizeEn || undefined,
    companyType: order.companyTypeEn || undefined,
    companyTypeEn: order.companyTypeEn || undefined,
    tradeModes: order.tradeModes,
    searchText: [
      order.companyNameEn,
      order.companyNameCn,
      effectiveIndustryName,
      effectiveCity,
      effectiveProvince,
      order.mainProductsText,
      order.productKeywordsEn.join(" "),
    ]
      .filter(Boolean)
      .join(" "),
    isPublished: true,
    listingTier: order.tier === "FREE_QUEUE" ? null : order.tier,
    isFeatured: order.tier === "FREE_QUEUE" ? false : Boolean(input.isFeatured),
    usccLast4,
    verifiedAt: order.tier === "FREE_QUEUE" ? null : now,
    verifiedExpiresAt: order.tier === "FREE_QUEUE" ? null : expiresAt,
    logoUrl: order.tier === "VERIFIED_PROFILE" ? order.logoUrl : null,
    companyBioEn: order.companyBioEn || null,
    exportMarkets: order.exportMarkets,
    certifications: order.certifications,
    certificationsVerified: Boolean(input.certificationsVerified) && order.certifications.length > 0,
    factoryImagesJson:
      order.tier === "VERIFIED_PROFILE" && order.factoryImagesJson
        ? (order.factoryImagesJson as Prisma.InputJsonValue)
        : undefined,
    featuredProductsJson:
      order.tier === "VERIFIED_PROFILE" && order.featuredProductsJson
        ? (order.featuredProductsJson as Prisma.InputJsonValue)
        : undefined,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
    publicContactEnabled: allowContact,
    publicContactLabel: allowContact ? order.publicContactLabel : null,
    publicContactRole: allowContact ? order.publicContactRole : null,
    publicSalesEmail: allowContact ? order.publicSalesEmail : null,
    publicPhone: allowContact ? order.publicPhone : null,
    publicWhatsapp: allowContact ? order.publicWhatsapp : null,
  };

  const result = await prisma.$transaction(async (tx) => {
    const supplier = targetSupplierId
      ? await tx.supplier.update({
          where: { id: targetSupplierId },
          data: supplierPayload,
        })
      : await tx.supplier.create({
          data: {
            slug: finalSlug,
            dataSource: "GoCNScout Verified Manufacturer Submission",
            ...supplierPayload,
          },
        });

    const updatedOrder = await tx.supplierListingOrder.update({
      where: { id: order.id },
      data: {
        status: "APPROVED",
        supplierId: supplier.id,
        citySlug: effectiveCitySlug,
        industrySlug: effectiveIndustrySlug,
        reviewerId: input.reviewerId,
        certificationsVerified: Boolean(input.certificationsVerified) && order.certifications.length > 0,
        isFeatured: order.tier === "FREE_QUEUE" ? false : Boolean(input.isFeatured),
        reviewNotes: input.reviewNotes || order.reviewNotes,
        reviewedAt: now,
        publishedAt: order.publishedAt || now,
        expiresAt,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: input.reviewerId,
        action: "SUPPLIER_LISTING_APPROVED",
        entity: "SupplierListingOrder",
        entityId: order.id,
        metadata: {
          supplierId: supplier.id,
          slug: supplier.slug,
          tier: order.tier,
          mergedExisting: Boolean(targetSupplierId),
          publicContactEnabled: allowContact,
        },
      },
    });

    return { supplier, order: updatedOrder };
  });

  revalidateListingPublicCaches({
    slug: result.supplier.slug,
    citySlug: effectiveCitySlug,
    industrySlug: effectiveIndustrySlug,
  });

  return result;
}
