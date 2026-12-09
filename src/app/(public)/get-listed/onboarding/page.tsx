import { CheckCircle2, Clock } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { OnboardingFormClient } from "@/components/listings/onboarding-form-client";
import { ButtonLink } from "@/components/ui/button";
import { createMetadata } from "@/config/seo";
import {
  getPaidListingPlan,
  type FactoryImageItem,
  type FeaturedProductItem,
  type VerificationDocItem,
} from "@/config/supplier-listing";
import { formatUsd } from "@/lib/utils";
import { findListingOrderByAccess } from "@/server/listings/repository";
import { listIndustryPagesCached } from "@/server/suppliers";

export const metadata = createMetadata({
  title: "Complete Your Verified Manufacturer Profile",
  description: "Submit corporate registration details, products, and optional public business contact for GoCNScout verification.",
  path: "/get-listed/onboarding",
  noindex: true,
});

export default async function ListingOnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; token?: string }>;
}) {
  const { session_id: sessionId, token: manageToken } = await searchParams;
  const [order, industryPages] = await Promise.all([
    findListingOrderByAccess({ sessionId, manageToken }),
    listIndustryPagesCached().catch(() => []),
  ]);
  const industryOptions = industryPages.map((item) => item.industryName).filter(Boolean);
  const plan = order ? getPaidListingPlan(order.tier) : null;

  if (!order || !order.paidAt || !plan || (order.tier !== "VERIFIED_STANDARD" && order.tier !== "VERIFIED_PROFILE")) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="container-page max-w-xl mx-auto text-center space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-2xl font-extrabold text-slate-950">Paid Listing Session Not Verified</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            We could not verify a completed payment for this link. If you just paid via Stripe, please check your
            confirmation email for your private onboarding link or email <strong>gerry@gocnscout.com</strong>.
          </p>
          <ButtonLink href="/get-listed">Back to Get Listed</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Get Listed", href: "/get-listed" },
          { label: "Profile Onboarding" },
        ]}
      />

      <section className="container-page pt-6 max-w-4xl mx-auto space-y-6">
        <div className="rounded-2xl border border-teal-200 bg-white p-6 md:p-8 shadow-xs flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-teal-600">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Payment Confirmed · {formatUsd(order.amountUsdCents)}
              </div>
              <h1 className="text-2xl font-extrabold text-slate-950">
                {plan.name} ({plan.nameZh})
              </h1>
              <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-teal-600" />
                {plan.turnaround} · Contact fields below are 100% optional
              </p>
            </div>
          </div>
        </div>

        <OnboardingFormClient
          sessionId={sessionId}
          manageToken={manageToken}
          industryOptions={industryOptions}
          order={{
            id: order.id,
            tier: order.tier,
            status: order.status,
            isIdentityLocked: Boolean(order.publishedAt),
            companyNameCn: order.companyNameCn,
            companyNameEn: order.companyNameEn,
            uscc: order.uscc,
            officialWebsiteUrl: order.officialWebsiteUrl,
            registeredAddressEn: order.registeredAddressEn,
            province: order.province,
            city: order.city,
            industryName: order.industryName,
            companyTypeEn: order.companyTypeEn,
            companySizeEn: order.companySizeEn,
            foundedYear: order.foundedYear,
            registeredCapital: order.registeredCapital,
            tradeModes: order.tradeModes,
            mainProductsText: order.mainProductsText,
            productKeywordsEn: order.productKeywordsEn,
            companyBioEn: order.companyBioEn,
            exportMarkets: order.exportMarkets,
            certifications: order.certifications,
            logoUrl: order.logoUrl,
            factoryImages: Array.isArray(order.factoryImagesJson)
              ? (order.factoryImagesJson as unknown as FactoryImageItem[])
              : [],
            featuredProducts: Array.isArray(order.featuredProductsJson)
              ? (order.featuredProductsJson as unknown as FeaturedProductItem[])
              : [],
            licensePrivateFileKey: order.licensePrivateFileKey,
            verificationDocs: Array.isArray(order.verificationDocsJson)
              ? (order.verificationDocsJson as unknown as VerificationDocItem[])
              : order.licensePrivateFileKey
                ? [{ key: order.licensePrivateFileKey, fileName: "Business License", kind: "license" as const }]
                : [],
            publicContactLabel: order.publicContactLabel,
            publicContactRole: order.publicContactRole,
            publicSalesEmail: order.publicSalesEmail,
            publicPhone: order.publicPhone,
            publicWhatsapp: order.publicWhatsapp,
            contactDisplayConsent: order.contactDisplayConsent,
            liveSlug: order.supplier?.slug || null,
          }}
        />
      </section>
    </div>
  );
}
