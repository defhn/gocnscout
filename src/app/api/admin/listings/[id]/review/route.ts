import { NextResponse } from "next/server";
import { adminReviewSchema } from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/server/auth";
import { captureServerEvent } from "@/server/analytics/posthog";
import {
  sendListingApprovedEmail,
  sendListingStatusUpdateEmail,
} from "@/server/listings/email";
import { approveListingOrderAndSyncSupplier } from "@/server/listings/repository";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdminUser();
    const { id } = await params;
    const body = await request.json();
    const parsed = adminReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "审核参数无效" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const existing = await prisma.supplierListingOrder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "未找到入驻订单" }, { status: 404 });
    }

    if (data.decision === "APPROVE") {
      const result = await approveListingOrderAndSyncSupplier({
        orderId: id,
        reviewerId: user.id,
        existingSupplierId: data.existingSupplierId,
        certificationsVerified: data.certificationsVerified,
        isFeatured: data.isFeatured,
        reviewNotes: data.reviewNotes,
        customSlug: data.customSlug,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
      });

      if (result.order.billingEmail && result.order.companyNameEn) {
        await sendListingApprovedEmail({
          to: result.order.billingEmail,
          companyNameEn: result.order.companyNameEn,
          slug: result.supplier.slug,
        });
      }

      await captureServerEvent({
        distinctId: result.order.billingEmail || result.order.id,
        event: "supplier_listing_approved",
        properties: {
          order_id: result.order.id,
          supplier_slug: result.supplier.slug,
          tier: result.order.tier,
          certifications_verified: Boolean(data.certificationsVerified),
        },
      });

      return NextResponse.json({
        ok: true,
        status: "APPROVED",
        supplierId: result.supplier.id,
        slug: result.supplier.slug,
      });
    }

    const nextStatus = data.decision === "REJECT" ? "REJECTED" : "CHANGES_REQUESTED";
    const updated = await prisma.supplierListingOrder.update({
      where: { id },
      data: {
        status: nextStatus,
        reviewerId: user.id,
        reviewNotes: data.reviewNotes || existing.reviewNotes,
        rejectionReason: data.rejectionReason || data.reviewNotes || null,
        reviewedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: `SUPPLIER_LISTING_${nextStatus}`,
        entity: "SupplierListingOrder",
        entityId: id,
        metadata: { reason: data.rejectionReason || data.reviewNotes || null },
      },
    });

    if (updated.billingEmail && updated.companyNameEn) {
      await sendListingStatusUpdateEmail({
        to: updated.billingEmail,
        companyNameEn: updated.companyNameEn,
        decision: data.decision,
        reason: data.rejectionReason || data.reviewNotes,
      });
    }

    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    console.error("[admin/listings/review] failed:", error);
    const message = error instanceof Error ? error.message : "审核操作失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
