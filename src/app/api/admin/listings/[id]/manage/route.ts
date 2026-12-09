import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/server/auth";
import { revalidateListingPublicCaches } from "@/server/listings/repository";

const manageActionSchema = z.object({
  action: z.enum(["HIDE", "RESTORE", "DELETE", "TOGGLE_FEATURED"]),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdminUser();
    const { id } = await params;
    const body = await request.json();
    const parsed = manageActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "无效的管理操作" }, { status: 400 });
    }

    const order = await prisma.supplierListingOrder.findUnique({
      where: { id },
      include: {
        supplier: {
          select: { id: true, slug: true, dataSource: true, citySlug: true, industrySlug: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "未找到入驻记录" }, { status: 404 });
    }

    const { action } = parsed.data;
    const slug = order.supplier?.slug || null;
    const citySlug = order.supplier?.citySlug || order.citySlug || null;
    const industrySlug = order.supplier?.industrySlug || order.industrySlug || null;

    if (action === "TOGGLE_FEATURED") {
      const nextFeatured = !order.isFeatured;
      await prisma.$transaction(async (tx) => {
        await tx.supplierListingOrder.update({
          where: { id: order.id },
          data: { isFeatured: nextFeatured, reviewerId: user.id, reviewedAt: new Date() },
        });
        if (order.supplierId) {
          await tx.supplier.update({
            where: { id: order.supplierId },
            data: { isFeatured: nextFeatured },
          });
        }
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: nextFeatured ? "SUPPLIER_LISTING_FEATURED" : "SUPPLIER_LISTING_UNFEATURED",
            entity: "SupplierListingOrder",
            entityId: order.id,
            metadata: { supplierId: order.supplierId, slug, isFeatured: nextFeatured },
          },
        });
      });

      revalidateListingPublicCaches({ slug, citySlug, industrySlug });
      return NextResponse.json({ ok: true, isFeatured: nextFeatured });
    }

    if (action === "HIDE") {
      await prisma.$transaction(async (tx) => {
        await tx.supplierListingOrder.update({
          where: { id: order.id },
          data: { status: "SUSPENDED", reviewerId: user.id, reviewedAt: new Date() },
        });
        if (order.supplierId) {
          await tx.supplier.update({
            where: { id: order.supplierId },
            data: { isPublished: false },
          });
        }
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "SUPPLIER_LISTING_HIDDEN",
            entity: "SupplierListingOrder",
            entityId: order.id,
            metadata: { supplierId: order.supplierId, slug },
          },
        });
      });

      revalidateListingPublicCaches({ slug, citySlug, industrySlug });
      return NextResponse.json({ ok: true, status: "SUSPENDED" });
    }

    if (action === "RESTORE") {
      await prisma.$transaction(async (tx) => {
        await tx.supplierListingOrder.update({
          where: { id: order.id },
          data: { status: "APPROVED", reviewerId: user.id, reviewedAt: new Date() },
        });
        if (order.supplierId) {
          await tx.supplier.update({
            where: { id: order.supplierId },
            data: {
              isPublished: true,
              listingTier: order.tier === "FREE_QUEUE" ? null : order.tier,
            },
          });
        }
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "SUPPLIER_LISTING_RESTORED",
            entity: "SupplierListingOrder",
            entityId: order.id,
            metadata: { supplierId: order.supplierId, slug },
          },
        });
      });

      revalidateListingPublicCaches({ slug, citySlug, industrySlug });
      return NextResponse.json({ ok: true, status: "APPROVED" });
    }

    // DELETE: remove order; if linked supplier was created specifically by this submission, delete it too.
    // If merged into a pre-existing directory supplier, strip verified/contact fields without erasing baseline row.
    await prisma.$transaction(async (tx) => {
      if (order.supplierId && order.supplier) {
        if (order.supplier.dataSource === "GoCNScout Verified Manufacturer Submission") {
          await tx.supplier.delete({ where: { id: order.supplierId } });
        } else {
          await tx.supplier.update({
            where: { id: order.supplierId },
            data: {
              listingTier: null,
              verifiedAt: null,
              verifiedExpiresAt: null,
              certificationsVerified: false,
              publicContactEnabled: false,
              publicContactLabel: null,
              publicContactRole: null,
              publicSalesEmail: null,
              publicPhone: null,
              publicWhatsapp: null,
            },
          });
        }
      }

      await tx.supplierListingOrder.delete({ where: { id: order.id } });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "SUPPLIER_LISTING_DELETED",
          entity: "SupplierListingOrder",
          entityId: order.id,
          metadata: {
            companyNameEn: order.companyNameEn,
            supplierId: order.supplierId,
            slug,
          },
        },
      });
    });

    revalidateListingPublicCaches({ slug, citySlug, industrySlug });
    return NextResponse.json({ ok: true, deleted: true });
  } catch (error) {
    console.error("[admin/listings/manage] failed:", error);
    return NextResponse.json({ error: "管理操作失败" }, { status: 500 });
  }
}
