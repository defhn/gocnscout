import Link from "next/link";
import { unstable_cache } from "next/cache";
import { ArrowRight, BadgeCheck, ExternalLink, Factory } from "lucide-react";
import { prisma } from "@/lib/db";

const listVerifiedManufacturersForDirectoryCached = unstable_cache(
  async (filter: { city?: string; industryName?: string }) =>
    prisma.supplier.findMany({
      where: {
        isPublished: true,
        listingTier: { in: ["VERIFIED_STANDARD", "VERIFIED_PROFILE"] },
        ...(filter.city ? { city: filter.city } : {}),
        ...(filter.industryName ? { industryName: filter.industryName } : {}),
      },
      orderBy: [{ listingTier: "desc" }, { verifiedAt: "desc" }],
      take: 6,
      select: {
        id: true,
        slug: true,
        exhibitorName: true,
        city: true,
        industryName: true,
        websiteUrl: true,
        productsText: true,
        listingTier: true,
        logoUrl: true,
      },
    }),
  ["public-verified-directory-strip-v1"],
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
  const verified = await listVerifiedManufacturersForDirectoryCached({ city, industryName }).catch(() => []);

  return (
    <div className="my-8 rounded-2xl border border-teal-200 bg-white p-5 md:p-6 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <BadgeCheck className="h-4 w-4 text-teal-600" />
            USCC &amp; Domain Verified Manufacturers · {label}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Identity &amp; official website verified by GoCNScout editors. Listings are never ranked by ad spend.
          </p>
        </div>
        <Link
          href="/get-listed"
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors"
        >
          Manufacture in {label}? Apply for Verification <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {verified.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {verified.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start gap-3">
                  {item.logoUrl ? (
                    <img
                      src={item.logoUrl}
                      alt={item.exhibitorName}
                      className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg border border-teal-200 bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
                      <Factory className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <Link
                      href={`/manufacturers/${item.slug}`}
                      className="text-sm font-bold text-slate-950 hover:text-teal-700 line-clamp-2"
                    >
                      {item.exhibitorName}
                    </Link>
                    <div className="text-[11px] font-semibold text-teal-700 mt-0.5">
                      {item.listingTier === "VERIFIED_PROFILE" ? "Verified Profile" : "Identity Reviewed"}
                    </div>
                  </div>
                </div>
                {item.productsText ? (
                  <p className="mt-2.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">{item.productsText}</p>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-xs">
                <Link
                  href={`/manufacturers/${item.slug}`}
                  className="font-bold text-teal-700 hover:underline"
                >
                  View Profile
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
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
