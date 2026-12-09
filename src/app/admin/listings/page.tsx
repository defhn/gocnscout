import { AdminListingsClient, type AdminListingItem } from "@/components/listings/admin-listings-client";
import type {
  FactoryImageItem,
  FeaturedProductItem,
  VerificationDocItem,
} from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { findCandidateSuppliersForOrder } from "@/server/listings/repository";
import { createPrivateDownloadUrl } from "@/server/storage";

export const dynamic = "force-dynamic";

export default async function AdminListingsPage() {
  const orders = await prisma.supplierListingOrder.findMany({
    orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
    take: 80,
    include: {
      supplier: {
        select: { id: true, slug: true, exhibitorName: true, listingTier: true },
      },
    },
  });

  const initialItems: AdminListingItem[] = await Promise.all(
    orders.map(async (order) => {
      const rawDocs = Array.isArray(order.verificationDocsJson)
        ? (order.verificationDocsJson as unknown as VerificationDocItem[])
        : [];
      const [candidates, licensePreviewUrl, verificationDocPreviews] = await Promise.all([
        order.status === "SUBMITTED" || order.status === "IN_REVIEW" || order.status === "FREE_QUEUED"
          ? findCandidateSuppliersForOrder(order)
          : Promise.resolve([]),
        order.licensePrivateFileKey
          ? createPrivateDownloadUrl(order.licensePrivateFileKey).catch(() => null)
          : Promise.resolve(null),
        Promise.all(
          rawDocs.map(async (doc) => ({
            ...doc,
            previewUrl: await createPrivateDownloadUrl(doc.key).catch(() => null),
          })),
        ),
      ]);

      return {
        id: order.id,
        tier: order.tier,
        status: order.status,
        publishedAt: order.publishedAt ? order.publishedAt.toISOString() : null,
        amountUsdCents: order.amountUsdCents,
        billingEmail: order.billingEmail,
        companyNameEn: order.companyNameEn,
        companyNameCn: order.companyNameCn,
        uscc: order.uscc,
        usccChecksumValid: order.usccChecksumValid,
        officialWebsiteUrl: order.officialWebsiteUrl,
        province: order.province,
        city: order.city,
        industryName: order.industryName,
        mainProductsText: order.mainProductsText,
        companyBioEn: order.companyBioEn,
        tradeModes: order.tradeModes,
        exportMarkets: order.exportMarkets,
        certifications: order.certifications,
        certificationsVerified: order.certificationsVerified,
        isFeatured: order.isFeatured,
        logoUrl: order.logoUrl,
        factoryImagesJson: Array.isArray(order.factoryImagesJson)
          ? (order.factoryImagesJson as unknown as FactoryImageItem[])
          : null,
        featuredProductsJson: Array.isArray(order.featuredProductsJson)
          ? (order.featuredProductsJson as unknown as FeaturedProductItem[])
          : null,
        publicContactLabel: order.publicContactLabel,
        publicContactRole: order.publicContactRole,
        publicSalesEmail: order.publicSalesEmail,
        publicPhone: order.publicPhone,
        publicWhatsapp: order.publicWhatsapp,
        contactDisplayConsent: order.contactDisplayConsent,
        contactConsentAt: order.contactConsentAt ? order.contactConsentAt.toISOString() : null,
        reviewNotes: order.reviewNotes,
        createdAt: order.createdAt.toISOString(),
        submittedAt: order.submittedAt ? order.submittedAt.toISOString() : null,
        supplier: order.supplier,
        candidates,
        licensePreviewUrl,
        verificationDocPreviews,
      };
    }),
  );

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">供应商入驻核验审核</h1>
        <p className="mt-1 text-sm text-slate-600">
          核验 18 位统一社会信用代码与官网一致性，支持合并至已有供应商记录或新建记录，审核通过后自动同步前台页面与 ISR 缓存。
        </p>
      </div>
      <AdminListingsClient initialItems={initialItems} />
    </section>
  );
}
