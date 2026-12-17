import { NextResponse } from "next/server";
import {
  getManualReviewPackage,
  getQuickCheckPackage,
  getTieredVerificationPrice,
  normalizeSupplierQuantity,
} from "@/config/manual-review";
import { absoluteUrl } from "@/lib/utils";
import { normalizeAnalysisUrl } from "@/server/analysis/contract";
import { createManualReviewCheckoutRequest, attachCheckoutSession } from "@/server/manual-review/repository";
import { stripe } from "@/server/stripe";
import { resolveActiveTemplatePromoCode } from "@/server/templates/credit";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const packageCode = url.searchParams.get("package") || "";
  const rawSupplierUrl = url.searchParams.get("supplierUrl") || "";
  const analysisId = url.searchParams.get("analysisId");
  const rawCreditCode = url.searchParams.get("creditCode");
  const requestedCount = normalizeSupplierQuantity(url.searchParams.get("count"));

  // Fast-path dynamic Stripe Checkout for Basic Identity ($39+) & Supplier Risk Screening ($89+)
  // Supports 1-5 suppliers with tiered bundle discounts (no Stripe Dashboard product setup required)
  const quickPkg = getQuickCheckPackage(packageCode);
  if (quickPkg) {
    const pricing = getTieredVerificationPrice(quickPkg.code, requestedCount);
    const activePromo = await resolveActiveTemplatePromoCode(rawCreditCode);
    const productTitle =
      pricing.count > 1 ? `${quickPkg.name} (${pricing.count} Suppliers)` : quickPkg.name;

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      ...(activePromo
        ? { discounts: [{ promotion_code: activePromo.promotionCodeId }] }
        : { allow_promotion_codes: true }),
      success_url: absoluteUrl(`/manual-review/order?session_id={CHECKOUT_SESSION_ID}`),
      cancel_url: absoluteUrl("/pricing?checkout=canceled"),
      metadata: {
        kind: "QUICK_CHECK",
        quickPackageCode: quickPkg.code,
        supplierCount: String(pricing.count),
        supplierHint: rawSupplierUrl.slice(0, 300),
        ...(activePromo ? { templateCreditCode: activePromo.code } : {}),
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: pricing.totalUsdCents,
            product_data: {
              name: productTitle,
              description: `${quickPkg.delivery} (${quickPkg.pdfPages} each). ${quickPkg.description}`,
            },
          },
        },
      ],
    });

    return NextResponse.redirect(session.url || absoluteUrl("/pricing"));
  }

  let pkg;
  try {
    pkg = getManualReviewPackage(packageCode);
  } catch {
    return NextResponse.json({ error: "Invalid manual review package" }, { status: 400 });
  }

  let supplierUrl: string;
  try {
    supplierUrl = normalizeAnalysisUrl(rawSupplierUrl || "https://example.com").normalizedUrl;
  } catch {
    return NextResponse.json({ error: "Invalid supplier URL" }, { status: 422 });
  }

  const tieredCode =
    pkg.code === "IDENTITY_SINGLE" || pkg.code === "DECISION_SINGLE" ? pkg.code : null;
  const effectiveCount = tieredCode ? requestedCount : pkg.supplierSlots;
  const effectiveAmountUsdCents = tieredCode
    ? getTieredVerificationPrice(tieredCode, requestedCount).totalUsdCents
    : pkg.amountUsdCents;
  const productTitle =
    tieredCode && effectiveCount > 1 ? `${pkg.name} (${effectiveCount} Suppliers)` : pkg.name;

  const review = await createManualReviewCheckoutRequest({
    packageCode: pkg.code,
    supplierUrl,
    analysisId,
    amountUsdCents: effectiveAmountUsdCents,
  });

  const activePromo = await resolveActiveTemplatePromoCode(rawCreditCode);

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    ...(activePromo
      ? { discounts: [{ promotion_code: activePromo.promotionCodeId }] }
      : { allow_promotion_codes: true }),
    success_url: absoluteUrl(`/manual-review/${review.id}?checkout=success&session_id={CHECKOUT_SESSION_ID}`),
    cancel_url: analysisId ? absoluteUrl(`/supplier-check/${analysisId}?checkout=canceled`) : absoluteUrl("/pricing?checkout=canceled"),
    metadata: {
      manualReviewId: review.id,
      manualReviewPackage: pkg.code,
      supplierCount: String(effectiveCount),
      analysisId: analysisId || "",
      ...(activePromo ? { templateCreditCode: activePromo.code } : {}),
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: effectiveAmountUsdCents,
          product_data: {
            name: productTitle,
            description: `${pkg.delivery}. ${pkg.description}`,
          },
        },
      },
    ],
  });

  if (session.id) {
    await attachCheckoutSession(review.id, session.id);
  }

  return NextResponse.redirect(session.url || absoluteUrl(`/manual-review/${review.id}`));
}
