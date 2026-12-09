import { NextResponse } from "next/server";
import { getPaidListingPlan } from "@/config/supplier-listing";
import { absoluteUrl } from "@/lib/utils";
import { captureServerEvent } from "@/server/analytics/posthog";
import { attachListingCheckoutSession, createPaidListingDraftOrder } from "@/server/listings/repository";
import { stripe } from "@/server/stripe";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tier = url.searchParams.get("tier") || "";
  const plan = getPaidListingPlan(tier);

  if (!plan || (plan.code !== "VERIFIED_STANDARD" && plan.code !== "VERIFIED_PROFILE")) {
    return NextResponse.json({ error: "Invalid supplier listing tier" }, { status: 400 });
  }

  try {
    const draft = await createPaidListingDraftOrder({
      tier: plan.code,
      amountUsdCents: plan.amountUsdCents,
    });

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      allow_promotion_codes: true,
      success_url: absoluteUrl(`/get-listed/onboarding?session_id={CHECKOUT_SESSION_ID}`),
      cancel_url: absoluteUrl("/get-listed?checkout=canceled"),
      metadata: {
        kind: "SUPPLIER_LISTING",
        tier: plan.code,
        listingOrderId: draft.id,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: plan.amountUsdCents,
            product_data: {
              name: `${plan.name} (1-Year Verified Indexing)`,
              description: `${plan.turnaround}. ${plan.summary}`,
            },
          },
        },
      ],
    });

    if (session.id) {
      await attachListingCheckoutSession(draft.id, session.id);
    }

    await captureServerEvent({
      distinctId: draft.id,
      event: "supplier_listing_checkout_started",
      properties: {
        tier: plan.code,
        amount_usd: plan.amountUsdCents / 100,
      },
    });

    return NextResponse.redirect(session.url || absoluteUrl("/get-listed"));
  } catch (error) {
    console.error("[listings/checkout] failed:", error);
    return NextResponse.json({ error: "Unable to create checkout session" }, { status: 500 });
  }
}
