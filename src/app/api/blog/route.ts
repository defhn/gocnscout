import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/server/auth";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  slug: z.string().trim().max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional().nullable().or(z.literal("")),
  title: z.string().trim().min(1).max(240),
  excerpt: z.string().max(600).optional().nullable(),
  content: z.record(z.string(), z.unknown()),
  coverImage: z.string().url().optional().nullable().or(z.literal("")),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  category: z.string().max(80).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  metaTitle: z.string().max(240).optional().nullable(),
  metaDescription: z.string().max(600).optional().nullable(),
  authorName: z.string().max(100).optional().nullable(),
  sourceFileName: z.string().max(255).optional().nullable(),
  trafficSource: z.string().max(40).optional(),
  searchViews: z.coerce.number().int().min(0).optional(),
  linkedinViews: z.coerce.number().int().min(0).optional(),
  xViews: z.coerce.number().int().min(0).optional(),
  youtubeViews: z.coerce.number().int().min(0).optional(),
  otherViews: z.coerce.number().int().min(0).optional(),
});

const STOP_WORDS = new Set(["a","an","the","and","or","but","in","on","at","to","for","of","with","by","is","it","its","if","be","as","was","are","how","your","my","our","can","do","did","from","this","that","have","has","what","which","who","will","up","out","about","into","not","step","guide","complete","every","must","know","before","making","first"]);

function shortSlugFromTitle(title: string): string {
  const words = slugify(title).split("-").filter(w => w.length > 0 && !STOP_WORDS.has(w));
  return words.slice(0, 4).join("-") || slugify(title).split("-").slice(0, 4).join("-") || "blog-post";
}

async function uniqueBlogSlug(title: string, requested?: string | null) {
  const base = requested?.trim()
    ? requested.replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 120)
    : shortSlugFromTitle(title);
  const safeBase = base || "blog-post";
  let candidate = safeBase;
  let suffix = 2;
  while (await prisma.blogPost.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    candidate = `${safeBase}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const search = url.searchParams.get("search")?.trim();
  const category = url.searchParams.get("category")?.trim();
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? 9) || 9));
  const where = {
    status: "PUBLISHED" as const,
    ...(category ? { category } : {}),
    ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" as const } }, { excerpt: { contains: search, mode: "insensitive" as const } }] } : {}),
  };
  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({ where, orderBy: { publishedAt: "desc" }, skip: (page - 1) * limit, take: limit, select: { id: true, slug: true, title: true, excerpt: true, coverImage: true, category: true, tags: true, authorName: true, publishedAt: true, updatedAt: true } }),
    prisma.blogPost.count({ where }),
  ]);
  return NextResponse.json({ posts, page, limit, total, totalPages: Math.ceil(total / limit) });
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdminUser();
    const payload = postSchema.parse(await request.json());
    const slug = await uniqueBlogSlug(payload.title, payload.slug);
    const post = await prisma.blogPost.create({
      data: {
        ...payload,
        slug,
        content: payload.content as object,
        coverImage: payload.coverImage || null,
        authorId: user.id,
        authorName: payload.authorName || user.name || "GoCNScout 编辑部",
        trafficSource: payload.trafficSource || "SEARCH",
        searchViews: payload.searchViews ?? 0,
        linkedinViews: payload.linkedinViews ?? 0,
        xViews: payload.xViews ?? 0,
        youtubeViews: payload.youtubeViews ?? 0,
        otherViews: payload.otherViews ?? 0,
        publishedAt: payload.status === "PUBLISHED" ? new Date() : null,
      },
    });
    revalidateTag("public-blog", "max");
    revalidatePath("/blog");
    revalidatePath("/blog/vetting-suppliers-china");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    const status = error instanceof z.ZodError ? 400 : 403;
    return NextResponse.json({ error: error instanceof z.ZodError ? "文章数据格式不正确" : "没有管理员权限" }, { status });
  }
}
