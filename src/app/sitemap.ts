import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";

// Render at request time (never prerender at build, so an empty/failed build-time DB can't be baked in),
// while the DB queries themselves are cached for 24h via unstable_cache below.
export const dynamic = "force-dynamic";

const MIN_CLUSTER_SUPPLIERS = 15;

async function fetchSitemapData() {
  const [industries, products, cities, verifiedManufacturers, blogPosts] = await Promise.all([
    prisma.industryPage.findMany({ where: { isIndexable: true }, select: { slug: true, updatedAt: true } }),
    prisma.productKeywordPage.findMany({ where: { isIndexable: true }, select: { slug: true, updatedAt: true } }),
    prisma.cityPage.findMany({
      where: { isIndexable: true },
      select: { slug: true, city: true, province: true, supplierCount: true, updatedAt: true },
    }),
    typeof prisma.supplier?.findMany === "function"
      ? prisma.supplier.findMany({
          where: {
            isPublished: true,
            listingTier: { in: ["VERIFIED_STANDARD", "VERIFIED_PROFILE"] },
          },
          select: { slug: true, updatedAt: true },
          take: 500,
        })
      : Promise.resolve([]),
    typeof prisma.blogPost?.findMany === "function"
      ? prisma.blogPost.findMany({
          where: { status: "PUBLISHED" },
          select: { slug: true, updatedAt: true, publishedAt: true },
          orderBy: { publishedAt: "desc" },
          take: 500,
        })
      : Promise.resolve([]),
  ]);

  const cityIndustryGroups =
    cities.length > 0
      ? await prisma.supplier.groupBy({
          by: ["city", "province", "industrySlug"],
          where: {
            isPublished: true,
            city: { in: cities.map((city) => city.city) },
            industrySlug: { not: null },
          },
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 150,
        })
      : [];

  return { industries, products, cities, cityIndustryGroups, verifiedManufacturers, blogPosts };
}

const getSitemapDataCached = unstable_cache(
  fetchSitemapData,
  ["public-xml-sitemap-v2"],
  { revalidate: 86400, tags: ["public-sitemap", "public-directories", "public-blog"] },
);

async function getSitemapData() {
  if (process.env.NODE_ENV === "test") {
    return fetchSitemapData();
  }
  return getSitemapDataCached();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Tier 1: Core commercial & conversion pages first for maximum crawl priority
  const primaryConversionRoutes: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }> = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "/pricing", priority: 0.95, changeFrequency: "weekly" },
    { path: "/templates", priority: 0.95, changeFrequency: "weekly" },
    { path: "/sample-report", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tools", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tools/uscc-decoder", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tools/landed-cost-calculator", priority: 0.9, changeFrequency: "weekly" },
    { path: "/blog", priority: 0.85, changeFrequency: "weekly" },
    { path: "/blog/vetting-suppliers-china", priority: 0.85, changeFrequency: "weekly" },
    { path: "/database", priority: 0.9, changeFrequency: "weekly" },
    { path: "/industries", priority: 0.85, changeFrequency: "weekly" },
    { path: "/cities", priority: 0.85, changeFrequency: "weekly" },
    { path: "/products", priority: 0.85, changeFrequency: "weekly" },
    { path: "/china-exporter-database", priority: 0.85, changeFrequency: "weekly" },
    { path: "/get-listed", priority: 0.85, changeFrequency: "weekly" },
    { path: "/data-license", priority: 0.8, changeFrequency: "monthly" },
  ];

  // Tier 2: Trust, E-E-A-T, and legal support pages
  const trustAndInfoRoutes: Array<{ path: string; priority: number; changeFrequency: "monthly" }> = [
    { path: "/methodology", priority: 0.7, changeFrequency: "monthly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.7, changeFrequency: "monthly" },
    { path: "/data-policy", priority: 0.6, changeFrequency: "monthly" },
    { path: "/sitemap", priority: 0.5, changeFrequency: "monthly" },
    { path: "/legal/terms", priority: 0.3, changeFrequency: "monthly" },
    { path: "/legal/privacy", priority: 0.3, changeFrequency: "monthly" },
    { path: "/legal/refund-policy", priority: 0.3, changeFrequency: "monthly" },
    { path: "/legal/acceptable-use", priority: 0.3, changeFrequency: "monthly" },
  ];

  const { industries, products, cities, cityIndustryGroups, verifiedManufacturers, blogPosts } = await getSitemapData();

  const cityByKey = new Map(cities.map((city) => [`${city.province}::${city.city}`, city]));
  const cityIndustryRoutes: MetadataRoute.Sitemap = [];
  for (const item of cityIndustryGroups) {
    const clusterCount = item._count?.id ?? 0;
    if (clusterCount < MIN_CLUSTER_SUPPLIERS) continue;

    const matchedCity = item.province ? cityByKey.get(`${item.province}::${item.city}`) : undefined;
    if (matchedCity && item.industrySlug) {
      cityIndustryRoutes.push({
        url: absoluteUrl(`/cities/${matchedCity.slug}/${item.industrySlug}`),
        lastModified: matchedCity.updatedAt || undefined,
        changeFrequency: "monthly",
        priority: 0.65,
      });
    }
  }

  return [
    ...primaryConversionRoutes.map((item) => ({
      url: absoluteUrl(item.path || "/"),
      changeFrequency: item.changeFrequency,
      priority: item.priority,
    })),
    ...industries.map((item) => ({
      url: absoluteUrl(`/industries/${item.slug}`),
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((item) => ({
      url: absoluteUrl(`/products/${item.slug}`),
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
    ...cities.map((item) => ({
      url: absoluteUrl(`/cities/${item.slug}`),
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...blogPosts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: post.updatedAt || post.publishedAt || undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...verifiedManufacturers.map((item) => ({
      url: absoluteUrl(`/manufacturers/${item.slug}`),
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...cityIndustryRoutes,
    ...trustAndInfoRoutes.map((item) => ({
      url: absoluteUrl(item.path),
      changeFrequency: item.changeFrequency,
      priority: item.priority,
    })),
  ];
}
