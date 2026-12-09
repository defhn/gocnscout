import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  industryPage: { findMany: vi.fn() },
  productKeywordPage: { findMany: vi.fn() },
  cityPage: { findMany: vi.fn() },
  supplier: { groupBy: vi.fn(), findMany: vi.fn() },
  blogPost: { findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ prisma: db }));
import sitemap, { dynamic } from "./sitemap";

describe("sitemap", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    const updatedAt = new Date("2026-01-01T00:00:00Z");
    db.industryPage.findMany.mockResolvedValue([{ slug: "toys", updatedAt }]);
    db.productKeywordPage.findMany.mockResolvedValue([{ slug: "dolls", updatedAt }]);
    db.cityPage.findMany.mockResolvedValue([
      { slug: "city-a", city: "Shared", province: "A", supplierCount: 50, updatedAt },
      { slug: "city-b", city: "Shared", province: "B", supplierCount: 80, updatedAt },
    ]);
    db.supplier.groupBy.mockResolvedValue([
      { city: "Shared", province: "B", industrySlug: "toys", _count: { id: 25 } },
      { city: "Shared", province: "B", industrySlug: "thin-niche", _count: { id: 3 } },
    ]);
    db.supplier.findMany.mockResolvedValue([{ slug: "verified-factory-ningbo", updatedAt }]);
    db.blogPost.findMany.mockResolvedValue([{ slug: "verify-china-business-license", updatedAt, publishedAt: updatedAt }]);
  });

  it("prioritizes core service/industry pages, includes published blogs and verified manufacturers, and excludes thin city-industry clusters (<15 suppliers)", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => new URL(entry.url).pathname);
    expect(dynamic).toBe("force-dynamic");
    expect(urls.slice(0, 4)).toEqual(["/", "/pricing", "/templates", "/sample-report"]);
    expect(urls).toEqual(
      expect.arrayContaining([
        "/blog",
        "/blog/vetting-suppliers-china",
        "/blog/verify-china-business-license",
        "/manufacturers/verified-factory-ningbo",
        "/industries/toys",
        "/products/dolls",
        "/cities/city-a",
        "/cities/city-b",
        "/cities/city-b/toys",
      ]),
    );
    expect(urls).not.toContain("/cities/city-b/thin-niche");
    expect(urls).not.toContain("/cities/city-a/toys");
    expect(urls).not.toContain("/custom-shortlist");
    expect(db.industryPage.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isIndexable: true } }));
  });

  it("fails instead of returning a misleading partial sitemap when the database is unavailable", async () => {
    db.industryPage.findMany.mockRejectedValue(new Error("database unavailable"));
    await expect(sitemap()).rejects.toThrow("database unavailable");
  });
});
