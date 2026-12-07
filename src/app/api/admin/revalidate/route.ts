import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/server/auth";

export const dynamic = "force-dynamic";

const ALLOWED_TAGS = new Set(["public-suppliers", "public-directories", "public-sitemap", "public-blog"]);

export async function POST(request: Request) {
  try {
    await requireAdminUser();
    const body = (await request.json().catch(() => ({}))) as {
      tags?: string[];
      paths?: string[];
    };

    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t) => ALLOWED_TAGS.has(t))
      : Array.from(ALLOWED_TAGS);

    for (const tag of tags) {
      revalidateTag(tag, "max");
    }

    const defaultPaths = ["/", "/database", "/industries", "/cities", "/products", "/sitemap", "/sitemap.xml"];
    const paths = Array.isArray(body.paths) && body.paths.length > 0
      ? body.paths.filter((p) => typeof p === "string" && p.startsWith("/"))
      : defaultPaths;

    for (const path of paths) {
      revalidatePath(path);
    }

    return NextResponse.json({ ok: true, revalidatedTags: tags, revalidatedPaths: paths });
  } catch {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
}
