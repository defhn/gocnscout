import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getPaidListingPlan } from "@/config/supplier-listing";
import { getDiyTemplate } from "@/config/templates";
import { requireEnv } from "@/lib/env";
import { prisma } from "@/lib/db";
import { sendListingPaidOnboardingEmail } from "@/server/listings/email";
import { markListingOrderPaid } from "@/server/listings/repository";
import { markManualReviewPaid } from "@/server/manual-review/repository";
import { stripe } from "@/server/stripe";
import { ensureTemplateUpgradePromoCode } from "@/server/templates/credit";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    const planCode = session.metadata?.planCode;
    const manualReviewId = session.metadata?.manualReviewId;

    if (userId && planCode) {
      const interval = session.metadata?.interval;
      await prisma.user.update({
        where: { id: userId },
        data: {
          planCode: planCode as "STARTER" | "GROWTH" | "PRO" | "TEAM",
          subscriptionStatus: "ACTIVE",
          billingInterval: interval === "YEAR" ? "YEAR" : "MONTH",
          stripeCustomerId: typeof session.customer === "string" ? session.customer : undefined,
          subscriptionStartedAt: new Date(),
        },
      });
    }

    if (manualReviewId) {
      await markManualReviewPaid({
        checkoutSessionId: session.id,
        paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : undefined,
      });
    }

    if (session.metadata?.kind === "DIY_TEMPLATE" && session.payment_status === "paid") {
      const templateProduct = getDiyTemplate(session.metadata?.templateCode || "");
      if (templateProduct) {
        await ensureTemplateUpgradePromoCode({
          sessionId: session.id,
          templateCode: templateProduct.code,
          amountUsdCents: session.amount_total || templateProduct.amountUsdCents,
          createdUnix: session.created || Math.floor(Date.now() / 1000),
        });
      }
    }

    if (session.metadata?.kind === "SUPPLIER_LISTING" && session.payment_status === "paid") {
      const plan = getPaidListingPlan(session.metadata?.tier || "");
      const marked = await markListingOrderPaid({
        orderId: session.metadata?.listingOrderId,
        checkoutSessionId: session.id,
        paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : undefined,
        customerId: typeof session.customer === "string" ? session.customer : undefined,
        billingEmail: session.customer_details?.email,
        billingName: session.customer_details?.name,
        amountUsdCents: session.amount_total ?? plan?.amountUsdCents,
      });

      if (marked && !marked.alreadyPaid && marked.order.billingEmail && plan) {
        await sendListingPaidOnboardingEmail({
          to: marked.order.billingEmail,
          planName: plan.name,
          amountUsdCents: marked.order.amountUsdCents,
          sessionId: session.id,
          rawManageToken: marked.rawManageToken,
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
