import { NextResponse } from "next/server";
import { getManualReviewPackage, getQuickCheckPackage } from "@/config/manual-review";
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

  // Fast-path dynamic Stripe Checkout for $39 Basic Identity Check & $89 Supplier Risk Screening
  // (No Stripe Dashboard product setup and no DB enum migration required)
  const quickPkg = getQuickCheckPackage(packageCode);
  if (quickPkg) {
    const activePromo = await resolveActiveTemplatePromoCode(rawCreditCode);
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
        supplierHint: rawSupplierUrl.slice(0, 300),
        ...(activePromo ? { templateCreditCode: activePromo.code } : {}),
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: quickPkg.amountUsdCents,
            product_data: {
              name: quickPkg.name,
              description: `${quickPkg.delivery} (${quickPkg.pdfPages}). ${quickPkg.description}`,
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

  const review = await createManualReviewCheckoutRequest({
    packageCode: pkg.code,
    supplierUrl,
    analysisId,
    amountUsdCents: pkg.amountUsdCents,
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
      analysisId: analysisId || "",
      ...(activePromo ? { templateCreditCode: activePromo.code } : {}),
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: pkg.amountUsdCents,
          product_data: {
            name: pkg.name,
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
