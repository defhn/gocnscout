import { NextResponse } from "next/server";
import type { SupplierListingStatus } from "@/generated/prisma/client";
import type { VerificationDocItem } from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/server/auth";
import { findCandidateSuppliersForOrder } from "@/server/listings/repository";
import { createPrivateDownloadUrl } from "@/server/storage";

export async function GET(request: Request) {
  try {
    await requireAdminUser();
    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status");

    const orders = await prisma.supplierListingOrder.findMany({
      where:
        statusParam && statusParam !== "ALL"
          ? { status: statusParam as SupplierListingStatus }
          : undefined,
      orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
      take: 80,
      include: {
        supplier: {
          select: { id: true, slug: true, exhibitorName: true, listingTier: true },
        },
      },
    });

    const items = await Promise.all(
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
          ...order,
          candidates,
          licensePreviewUrl,
          verificationDocPreviews,
        };
      }),
    );

    return NextResponse.json({ items });
  } catch (error) {
    console.error("[admin/listings] GET failed:", error);
    return NextResponse.json({ error: "无管理员权限或查询失败" }, { status: 403 });
  }
}
