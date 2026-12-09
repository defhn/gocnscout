import Link from "next/link";
import { unstable_cache } from "next/cache";
import { ArrowRight, BadgeCheck, ExternalLink, Factory, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";

const listTop3SpotlightManufacturersCached = unstable_cache(
  async (filter: { city?: string; industryName?: string }) => {
    const baseWhere = {
      isPublished: true,
      ...(filter.city ? { city: filter.city } : {}),
      ...(filter.industryName ? { industryName: filter.industryName } : {}),
    };

    const verified = await prisma.supplier.findMany({
      where: {
        ...baseWhere,
        listingTier: { in: ["VERIFIED_STANDARD", "VERIFIED_PROFILE"] },
      },
      orderBy: [{ isFeatured: "desc" }, { listingTier: "desc" }, { verifiedAt: "desc" }],
      take: 3,
      select: {
        id: true,
        slug: true,
        exhibitorName: true,
        city: true,
        industryName: true,
        websiteUrl: true,
        productsText: true,
        listingTier: true,
        isFeatured: true,
        logoUrl: true,
        exhibitionSessionCount: true,
      },
    });

    if (verified.length >= 3) {
      return verified.map((item) => ({ ...item, isVerified: true }));
    }

    const needed = 3 - verified.length;
    const excludeIds = verified.map((v) => v.id);
    const fallback = await prisma.supplier.findMany({
      where: {
        ...baseWhere,
        id: excludeIds.length > 0 ? { notIn: excludeIds } : undefined,
        listingTier: null,
        websiteUrl: { not: null },
      },
      orderBy: [{ exhibitionSessionCount: "desc" }, { registeredCapitalRmb: "desc" }],
      take: needed,
      select: {
        id: true,
        slug: true,
        exhibitorName: true,
        city: true,
        industryName: true,
        websiteUrl: true,
        productsText: true,
        listingTier: true,
        isFeatured: true,
        logoUrl: true,
        exhibitionSessionCount: true,
      },
    });

    return [
      ...verified.map((item) => ({ ...item, isVerified: true })),
      ...fallback.map((item) => ({ ...item, isVerified: false })),
    ];
  },
  ["public-top3-spotlight-manufacturers-v2"],
  { revalidate: 604800, tags: ["public-suppliers"] },
);

export async function VerifiedManufacturersStrip({
  label,
  city,
  industryName,
}: {
  label: string;
  city?: string;
  industryName?: string;
}) {
  const items = await listTop3SpotlightManufacturersCached({ city, industryName }).catch(() => []);
  const verifiedCount = items.filter((i) => i.isVerified).length;

  return (
    <div className="my-8 rounded-2xl border border-teal-200 bg-white p-5 md:p-6 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <BadgeCheck className="h-4 w-4 text-teal-600" />
            Top 3 Featured &amp; Spotlight Manufacturers · {label}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {verifiedCount > 0
              ? "USCC-verified featured manufacturers appear first; open slots are auto-selected from active directory exporters by public data completeness."
              : "Data-selected exporter spotlights based on active official website and multi-session exhibition history. Verified manufacturers are prioritized when available."}
          </p>
        </div>
        <Link
          href="/get-listed"
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
        >
          Manufacture in {label}? Apply for Verified Top 3 <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                item.isVerified
                  ? item.isFeatured
                    ? "border-amber-300 bg-amber-50/30"
                    : "border-teal-200 bg-teal-50/20"
                  : "border-slate-200 bg-slate-50/50"
              }`}
            >
              <div>
                <div className="flex items-start gap-3">
                  {item.isVerified && item.logoUrl ? (
                    <img
                      src={item.logoUrl}
                      alt={item.exhibitorName}
                      className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1 shrink-0"
                    />
                  ) : (
                    <div
                      className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${
                        item.isVerified
                          ? "border-teal-200 bg-teal-50 text-teal-700"
                          : "border-slate-200 bg-white text-slate-500"
                      }`}
                    >
                      <Factory className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <Link
                      href={item.isVerified ? `/manufacturers/${item.slug}` : `/suppliers/${item.slug}`}
                      className="text-sm font-bold text-slate-950 hover:text-teal-700 line-clamp-2"
                    >
                      {item.exhibitorName}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {item.isVerified ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.isFeatured
                              ? "bg-amber-100 text-amber-900 border border-amber-300"
                              : "bg-teal-600 text-white"
                          }`}
                        >
                          {item.isFeatured ? <Sparkles className="h-2.5 w-2.5" /> : <BadgeCheck className="h-2.5 w-2.5" />}
                          {item.isFeatured
                            ? "Featured Verified"
                            : item.listingTier === "VERIFIED_PROFILE"
                              ? "Verified Profile"
                              : "Identity Reviewed"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Directory Spotlight · Unclaimed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {item.productsText ? (
                  <p className="mt-2.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">{item.productsText}</p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-xs">
                {item.isVerified ? (
                  <>
                    <Link
                      href={`/manufacturers/${item.slug}`}
                      className="font-bold text-teal-700 hover:underline"
                    >
                      View Verified Profile
                    </Link>
                    {item.websiteUrl ? (
                      <a
                        href={item.websiteUrl}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-teal-700"
                      >
                        Official Website <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Link
                      href={`/suppliers/${item.slug}`}
                      className="font-semibold text-slate-700 hover:text-teal-700 hover:underline"
                    >
                      View Record
                    </Link>
                    <Link
                      href="/get-listed"
                      className="font-bold text-amber-700 hover:underline"
                    >
                      Claim &amp; Verify →
                    </Link>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
