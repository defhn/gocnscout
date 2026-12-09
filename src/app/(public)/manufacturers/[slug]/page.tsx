import { notFound } from "next/navigation";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import {
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ExternalLink,
  Factory,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { createMetadata } from "@/config/seo";
import type { FactoryImageItem, FeaturedProductItem } from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 604800;

const getVerifiedManufacturerBySlugCached = unstable_cache(
  async (slug: string) =>
    prisma.supplier.findFirst({
      where: {
        slug,
        isPublished: true,
        listingTier: { in: ["VERIFIED_STANDARD", "VERIFIED_PROFILE"] },
      },
      select: {
        id: true,
        slug: true,
        exhibitorName: true,
        exhibitorNameCn: true,
        industryName: true,
        industrySlug: true,
        province: true,
        city: true,
        citySlug: true,
        websiteUrl: true,
        publicAddress: true,
        productsText: true,
        productKeywordsEn: true,
        foundedYear: true,
        registeredCapital: true,
        companySize: true,
        companyType: true,
        tradeModes: true,
        listingTier: true,
        usccLast4: true,
        verifiedAt: true,
        verifiedExpiresAt: true,
        logoUrl: true,
        companyBioEn: true,
        exportMarkets: true,
        certifications: true,
        certificationsVerified: true,
        factoryImagesJson: true,
        featuredProductsJson: true,
        seoTitle: true,
        seoDescription: true,
        publicContactEnabled: true,
        publicContactLabel: true,
        publicContactRole: true,
        publicSalesEmail: true,
        publicPhone: true,
        publicWhatsapp: true,
        updatedAt: true,
      },
    }),
  ["public-verified-manufacturer-v1"],
  { revalidate: 604800, tags: ["public-suppliers"] },
);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supplier = await getVerifiedManufacturerBySlugCached(slug).catch(() => null);
  if (!supplier) {
    return createMetadata({
      title: "Verified Manufacturer Profile Not Found",
      description: "This verified manufacturer profile is not available.",
      noindex: true,
    });
  }

  const location = [supplier.city, supplier.province].filter(Boolean).join(", ");
  return createMetadata({
    title:
      supplier.seoTitle ||
      `${supplier.exhibitorName} — Verified ${supplier.industryName} Manufacturer in ${location || "China"}`,
    description:
      supplier.seoDescription ||
      `Verified China manufacturer profile for ${supplier.exhibitorName} (${location || "China"}). USCC & domain reviewed profile covering ${supplier.industryName}, OEM/ODM capabilities, and official website.`,
    path: `/manufacturers/${slug}`,
    noindex: false,
  });
}

export default async function VerifiedManufacturerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supplier = await getVerifiedManufacturerBySlugCached(slug).catch(() => null);
  if (!supplier) notFound();

  const isProfileTier = supplier.listingTier === "VERIFIED_PROFILE";
  const factoryImages = Array.isArray(supplier.factoryImagesJson)
    ? (supplier.factoryImagesJson as unknown as FactoryImageItem[])
    : [];
  const featuredProducts = Array.isArray(supplier.featuredProductsJson)
    ? (supplier.featuredProductsJson as unknown as FeaturedProductItem[])
    : [];

  const location = [supplier.city, supplier.province, "China"].filter(Boolean).join(", ");
  const hasPublicContact =
    supplier.publicContactEnabled &&
    Boolean(
      supplier.publicSalesEmail ||
        supplier.publicPhone ||
        supplier.publicWhatsapp ||
        supplier.publicContactLabel,
    );

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: supplier.exhibitorName,
    alternateName: supplier.exhibitorNameCn || undefined,
    url: supplier.websiteUrl || absoluteUrl(`/manufacturers/${supplier.slug}`),
    logo: supplier.logoUrl || undefined,
    description: supplier.companyBioEn || supplier.productsText || undefined,
    address: {
      "@type": "PostalAddress",
      addressLocality: supplier.city || undefined,
      addressRegion: supplier.province || undefined,
      addressCountry: "CN",
      streetAddress: supplier.publicAddress || undefined,
    },
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          supplier.citySlug && supplier.city
            ? { label: `${supplier.city} Manufacturers`, href: `/cities/${supplier.citySlug}` }
            : { label: "Cities", href: "/cities" },
          { label: supplier.exhibitorName },
        ]}
      />

      <section className="container-page pt-4 space-y-6">
        {/* Header Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-start gap-4 max-w-3xl">
              {isProfileTier && supplier.logoUrl ? (
                <img
                  src={supplier.logoUrl}
                  alt={`${supplier.exhibitorName} Logo`}
                  className="h-16 w-16 rounded-2xl border border-slate-200 bg-white object-contain p-1.5 shrink-0"
                />
              ) : (
                <div className="h-16 w-16 rounded-2xl border border-teal-200 bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
                  <Factory className="h-8 w-8" />
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-3 py-1 text-[11px] font-bold text-white">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {isProfileTier ? "Verified Manufacturer Profile" : "Identity Reviewed Listing"}
                  </span>
                  {supplier.industrySlug ? (
                    <Link href={`/industries/${supplier.industrySlug}`}>
                      <Badge className="bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100">
                        {supplier.industryName}
                      </Badge>
                    </Link>
                  ) : (
                    <Badge className="bg-slate-100 text-slate-700">{supplier.industryName}</Badge>
                  )}
                </div>

                <h1 className="mt-3 text-3xl md:text-4xl font-extrabold tracking-tight text-slate-950">
                  {supplier.exhibitorName}
                </h1>
                {supplier.exhibitorNameCn ? (
                  <p className="mt-1 text-sm font-medium text-slate-500">{supplier.exhibitorNameCn}</p>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    {location}
                  </span>
                  {supplier.verifiedAt ? (
                    <span className="inline-flex items-center gap-1.5 text-teal-700 font-semibold">
                      <CheckCircle2 className="h-4 w-4" />
                      USCC &amp; Domain Reviewed:{" "}
                      {new Date(supplier.verifiedAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  ) : null}
                  {supplier.usccLast4 ? (
                    <span className="font-mono text-[11px] text-slate-500">
                      USCC Ending: ****{supplier.usccLast4}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Crawlable Official Website Link */}
            <div className="flex flex-col gap-2.5 min-w-[220px]">
              {supplier.websiteUrl ? (
                <a
                  href={supplier.websiteUrl}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold !text-white shadow-sm hover:bg-teal-700 transition-colors"
                >
                  <Globe className="h-4 w-4" />
                  Visit Official Website
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : null}
              <Link
                href={`/pricing?supplier=${encodeURIComponent(supplier.exhibitorName)}#human-review`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <ShieldCheck className="h-4 w-4 text-teal-600" />
                Order Independent Risk Audit ($39+)
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
          <div className="space-y-6">
            {/* Company Overview */}
            <Card className="border-slate-200 bg-white">
              <CardContent className="p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-slate-950 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-teal-600" />
                  Company &amp; Manufacturing Overview
                </h2>
                {supplier.companyBioEn ? (
                  <p className="text-sm leading-7 text-slate-700 whitespace-pre-line">{supplier.companyBioEn}</p>
                ) : null}
                {supplier.productsText ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Main Products</div>
                    <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">{supplier.productsText}</p>
                  </div>
                ) : null}

                {supplier.productKeywordsEn.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {supplier.productKeywordsEn.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {/* Featured Products (VERIFIED_PROFILE) */}
            {isProfileTier && featuredProducts.length > 0 ? (
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-6 space-y-4">
                  <h2 className="text-lg font-extrabold text-slate-950">Featured OEM / ODM Products</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {featuredProducts.map((product, idx) => (
                      <div
                        key={`${product.name}-${idx}`}
                        className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40 flex flex-col"
                      >
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-44 w-full object-cover bg-slate-100"
                          />
                        ) : null}
                        <div className="p-4 space-y-2 flex-1">
                          <h3 className="text-sm font-bold text-slate-950">{product.name}</h3>
                          {product.summary ? (
                            <p className="text-xs text-slate-600 leading-relaxed">{product.summary}</p>
                          ) : null}
                          <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-teal-800">
                            {product.moq ? (
                              <span className="rounded bg-teal-50 px-2 py-0.5">MOQ: {product.moq}</span>
                            ) : null}
                            {product.leadTime ? (
                              <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5">
                                Lead Time: {product.leadTime}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {/* Factory Gallery (VERIFIED_PROFILE) */}
            {isProfileTier && factoryImages.length > 0 ? (
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-6 space-y-4">
                  <h2 className="text-lg font-extrabold text-slate-950">Factory &amp; Production Facilities</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {factoryImages.map((img, idx) => (
                      <figure
                        key={`${img.url}-${idx}`}
                        className="rounded-2xl border border-slate-200 overflow-hidden bg-white"
                      >
                        <img
                          src={img.url}
                          alt={img.caption || `${supplier.exhibitorName} facility ${idx + 1}`}
                          className="h-48 w-full object-cover bg-slate-100"
                        />
                        {img.caption ? (
                          <figcaption className="px-3.5 py-2.5 text-xs font-medium text-slate-600">
                            {img.caption}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* Right Sidebar */}
          <div className="space-y-5">
            {/* Key Corporate Specs */}
            <Card className="border-slate-200 bg-white">
              <CardContent className="p-5 space-y-3 text-xs">
                <h2 className="text-sm font-extrabold text-slate-950 border-b border-slate-100 pb-2">
                  Verified Corporate Specs
                </h2>
                <dl className="grid gap-2.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Company Type</dt>
                    <dd className="font-semibold text-slate-900 text-right">{supplier.companyType || "Manufacturer"}</dd>
                  </div>
                  {supplier.foundedYear ? (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Founded Year</dt>
                      <dd className="font-semibold text-slate-900">{supplier.foundedYear}</dd>
                    </div>
                  ) : null}
                  {supplier.companySize ? (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Team Size</dt>
                      <dd className="font-semibold text-slate-900">{supplier.companySize}</dd>
                    </div>
                  ) : null}
                  {supplier.registeredCapital ? (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Registered Capital</dt>
                      <dd className="font-semibold text-slate-900 text-right">{supplier.registeredCapital}</dd>
                    </div>
                  ) : null}
                  {supplier.publicAddress ? (
                    <div className="pt-1 border-t border-slate-100">
                      <dt className="text-slate-500">Business Location</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900">{supplier.publicAddress}</dd>
                    </div>
                  ) : null}
                </dl>

                {supplier.tradeModes.length > 0 ? (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-slate-500 mb-1.5">Trade Modes</div>
                    <div className="flex flex-wrap gap-1.5">
                      {supplier.tradeModes.map((m) => (
                        <span key={m} className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {supplier.exportMarkets.length > 0 ? (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-slate-500 mb-1.5">Export Markets</div>
                    <div className="flex flex-wrap gap-1.5">
                      {supplier.exportMarkets.map((m) => (
                        <span key={m} className="rounded bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {supplier.certifications.length > 0 ? (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Award className="h-3.5 w-3.5 text-teal-600" /> Certifications
                      </span>
                      {supplier.certificationsVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                          <CheckCircle2 className="h-3 w-3" /> Certificates Reviewed
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          Self-Declared
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {supplier.certifications.map((c) => (
                        <span key={c} className="rounded border border-slate-200 px-2 py-0.5 font-semibold text-slate-700">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {/* Opt-In Direct Business Contact Card (only shown when explicitly consented) */}
            {hasPublicContact ? (
              <Card className="border-teal-200 bg-white">
                <CardContent className="p-5 space-y-3 text-xs">
                  <div className="border-b border-slate-100 pb-2">
                    <h2 className="text-sm font-extrabold text-slate-950">Direct Business Contact</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Authorized for public display by the manufacturer
                    </p>
                  </div>
                  {supplier.publicContactLabel ? (
                    <div className="font-bold text-slate-900">
                      {supplier.publicContactLabel}
                      {supplier.publicContactRole ? (
                        <span className="font-normal text-slate-500"> · {supplier.publicContactRole}</span>
                      ) : null}
                    </div>
                  ) : null}
                  {supplier.publicSalesEmail ? (
                    <a
                      href={`mailto:${supplier.publicSalesEmail}`}
                      className="flex items-center gap-2 font-semibold text-teal-700 hover:underline"
                    >
                      <Mail className="h-4 w-4 shrink-0" />
                      {supplier.publicSalesEmail}
                    </a>
                  ) : null}
                  {supplier.publicPhone ? (
                    <div className="flex items-center gap-2 font-semibold text-slate-700">
                      <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                      {supplier.publicPhone}
                    </div>
                  ) : null}
                  {supplier.publicWhatsapp ? (
                    <div className="flex items-center gap-2 font-semibold text-emerald-700">
                      <MessageSquare className="h-4 w-4 shrink-0" />
                      WhatsApp: {supplier.publicWhatsapp}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            {/* Buyer Independence Disclosure */}
            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white space-y-2.5 text-xs">
              <div className="font-bold text-teal-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                Independent Verification Notice
              </div>
              <p className="text-slate-300 leading-relaxed">
                Directory listing confirms 18-digit USCC &amp; official website ownership at the review date. Before
                wiring a deposit, buyers can order an independent, confidential Chinese court, enforcement, and
                shareholder screening report.
              </p>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1 font-bold text-teal-300 hover:text-teal-200 underline"
              >
                Explore Buyer Verification Reports ($39–$249)
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
