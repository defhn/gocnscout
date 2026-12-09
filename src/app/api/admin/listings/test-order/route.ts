import { NextResponse } from "next/server";
import { getPaidListingPlan, SUPPLIER_PRIVACY_POLICY_VERSION } from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/server/auth";
import { generateManageToken } from "@/server/listings/repository";

export async function POST(request: Request) {
  try {
    const { user } = await requireAdminUser();
    const body = await request.json().catch(() => ({}));
    const tier = body?.tier === "VERIFIED_STANDARD" ? "VERIFIED_STANDARD" : "VERIFIED_PROFILE";
    const plan = getPaidListingPlan(tier);
    if (!plan) {
      return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
    }

    const { rawToken, tokenHash } = generateManageToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    const order = await prisma.supplierListingOrder.create({
      data: {
        tier,
        status: "PAID_PENDING_INTAKE",
        amountUsdCents: 0,
        currency: "usd",
        billingInterval: "YEAR",
        billingEmail: user.email,
        billingName: `${user.name || "Admin"} (Test Order)`,
        paidAt: now,
        expiresAt,
        manageTokenHash: tokenHash,
        privacyPolicyVersion: SUPPLIER_PRIVACY_POLICY_VERSION,
        reviewNotes: "Admin internal test order (bypassed Stripe payment)",
      },
      select: { id: true, tier: true, status: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "SUPPLIER_LISTING_TEST_ORDER_CREATED",
        entity: "SupplierListingOrder",
        entityId: order.id,
        metadata: { tier },
      },
    });

    return NextResponse.json(
      {
        ok: true,
        order,
        onboardingPath: `/get-listed/onboarding?token=${encodeURIComponent(rawToken)}`,
        managePath: `/get-listed/manage?token=${encodeURIComponent(rawToken)}`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[admin/listings/test-order] failed:", error);
    return NextResponse.json({ error: "创建测试单失败，请确认管理员权限" }, { status: 403 });
  }
}
