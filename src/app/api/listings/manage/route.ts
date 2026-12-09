import { NextResponse } from "next/server";
import { hasAnyPublicContact, manageContactSchema } from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import {
  findListingOrderByAccess,
  revalidateListingPublicCaches,
} from "@/server/listings/repository";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const sessionId = url.searchParams.get("session_id");
  if (!token && !sessionId) {
    return NextResponse.json({ error: "Missing management token" }, { status: 400 });
  }

  const order = await findListingOrderByAccess({ manageToken: token, sessionId });
  if (!order) {
    return NextResponse.json({ error: "Invalid or expired management token" }, { status: 404 });
  }

  return NextResponse.json({
    order: {
      id: order.id,
      tier: order.tier,
      status: order.status,
      companyNameEn: order.companyNameEn,
      companyNameCn: order.companyNameCn,
      officialWebsiteUrl: order.officialWebsiteUrl,
      expiresAt: order.expiresAt,
      publishedAt: order.publishedAt,
      publicContactLabel: order.publicContactLabel,
      publicContactRole: order.publicContactRole,
      publicSalesEmail: order.publicSalesEmail,
      publicPhone: order.publicPhone,
      publicWhatsapp: order.publicWhatsapp,
      contactDisplayConsent: order.contactDisplayConsent,
      contactConsentAt: order.contactConsentAt,
      contactWithdrawnAt: order.contactWithdrawnAt,
      liveSlug: order.supplier?.slug || null,
    },
  });
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = manageContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const isStripeSession = data.token.startsWith("cs_");
    const order = await findListingOrderByAccess(
      isStripeSession ? { sessionId: data.token } : { manageToken: data.token },
    );
    if (!order) {
      return NextResponse.json({ error: "Invalid management token" }, { status: 404 });
    }

    const now = new Date();
    const isWithdraw = data.action === "WITHDRAW_CONTACT" || !hasAnyPublicContact(data);

    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.supplierListingOrder.update({
        where: { id: order.id },
        data: isWithdraw
          ? {
              contactDisplayConsent: false,
              contactWithdrawnAt: now,
              publicContactLabel: null,
              publicContactRole: null,
              publicSalesEmail: null,
              publicPhone: null,
              publicWhatsapp: null,
            }
          : {
              contactDisplayConsent: true,
              contactConsentAt: now,
              contactWithdrawnAt: null,
              publicContactLabel: data.publicContactLabel || null,
              publicContactRole: data.publicContactRole || null,
              publicSalesEmail: data.publicSalesEmail || null,
              publicPhone: data.publicPhone || null,
              publicWhatsapp: data.publicWhatsapp || null,
            },
      });

      if (order.supplierId) {
        await tx.supplier.update({
          where: { id: order.supplierId },
          data: isWithdraw
            ? {
                publicContactEnabled: false,
                publicContactLabel: null,
                publicContactRole: null,
                publicSalesEmail: null,
                publicPhone: null,
                publicWhatsapp: null,
              }
            : {
                publicContactEnabled: true,
                publicContactLabel: data.publicContactLabel || null,
                publicContactRole: data.publicContactRole || null,
                publicSalesEmail: data.publicSalesEmail || null,
                publicPhone: data.publicPhone || null,
                publicWhatsapp: data.publicWhatsapp || null,
              },
        });
      }

      return updatedOrder;
    });

    if (order.supplier?.slug) {
      revalidateListingPublicCaches({
        slug: order.supplier.slug,
        citySlug: order.citySlug,
        industrySlug: order.industrySlug,
      });
    }

    return NextResponse.json({
      ok: true,
      contactDisplayConsent: updated.contactDisplayConsent,
      withdrawn: isWithdraw,
    });
  } catch (error) {
    console.error("[listings/manage] failed:", error);
    return NextResponse.json({ error: "Unable to update contact preferences" }, { status: 500 });
  }
}
