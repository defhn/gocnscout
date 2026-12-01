import {
  buildTemplateCreditCode,
  TEMPLATE_CREDIT_MIN_ORDER_CENTS,
  TEMPLATE_CREDIT_WINDOW_DAYS,
  type TemplateCode,
} from "@/config/templates";
import { stripe } from "@/server/stripe";

export interface TemplateCreditGrant {
  promotionCodeId: string | null;
  code: string;
  expiresAtUnix: number;
  active: boolean;
  timesRedeemed: number;
}

const CREDIT_CODE_PATTERN = /^GCS-(?:14D|CREDIT)-[A-Z0-9]{6}$/i;

/**
 * Idempotently provisions a single-use, 14-day Stripe Promotion Code
 * worth 100% of a paid DIY Template purchase, restricted to human-review
 * orders of $149+.
 */
export async function ensureTemplateUpgradePromoCode(params: {
  sessionId: string;
  templateCode: TemplateCode;
  amountUsdCents: number;
  createdUnix: number;
}): Promise<TemplateCreditGrant> {
  const code = buildTemplateCreditCode(params.sessionId);
  const expiresAtUnix = params.createdUnix + TEMPLATE_CREDIT_WINDOW_DAYS * 86_400;
  const nowUnix = Math.floor(Date.now() / 1000);
  const client = stripe();

  const existing = await client.promotionCodes.list({ code, limit: 1 });
  const found = existing.data[0];
  if (found) {
    return {
      promotionCodeId: found.id,
      code: found.code,
      expiresAtUnix: found.expires_at ?? expiresAtUnix,
      active: found.active && (found.expires_at ? found.expires_at > nowUnix : true),
      timesRedeemed: found.times_redeemed,
    };
  }

  if (expiresAtUnix <= nowUnix) {
    return {
      promotionCodeId: null,
      code,
      expiresAtUnix,
      active: false,
      timesRedeemed: 0,
    };
  }

  try {
    const coupon = await client.coupons.create({
      amount_off: params.amountUsdCents,
      currency: "usd",
      duration: "once",
      max_redemptions: 1,
      redeem_by: expiresAtUnix,
      name: `DIY Template 14-Day Credit (${params.templateCode})`,
      metadata: {
        kind: "DIY_TEMPLATE_CREDIT",
        templateCode: params.templateCode,
        sourceSessionId: params.sessionId,
      },
    });

    const promo = await client.promotionCodes.create({
      promotion: {
        type: "coupon",
        coupon: coupon.id,
      },
      code,
      max_redemptions: 1,
      expires_at: expiresAtUnix,
      restrictions: {
        minimum_amount: TEMPLATE_CREDIT_MIN_ORDER_CENTS,
        minimum_amount_currency: "usd",
      },
      metadata: {
        kind: "DIY_TEMPLATE_CREDIT",
        templateCode: params.templateCode,
        sourceSessionId: params.sessionId,
      },
    });

    return {
      promotionCodeId: promo.id,
      code: promo.code,
      expiresAtUnix: promo.expires_at ?? expiresAtUnix,
      active: promo.active,
      timesRedeemed: promo.times_redeemed,
    };
  } catch {
    // Handle race condition if webhook and success page fire simultaneously
    const retry = await client.promotionCodes.list({ code, limit: 1 });
    const raced = retry.data[0];
    if (raced) {
      return {
        promotionCodeId: raced.id,
        code: raced.code,
        expiresAtUnix: raced.expires_at ?? expiresAtUnix,
        active: raced.active && (raced.expires_at ? raced.expires_at > nowUnix : true),
        timesRedeemed: raced.times_redeemed,
      };
    }

    return {
      promotionCodeId: null,
      code,
      expiresAtUnix,
      active: false,
      timesRedeemed: 0,
    };
  }
}

/**
 * Resolves a customer-supplied credit code to an active, unredeemed Stripe
 * Promotion Code ID that can be pre-applied to a Manual Review Checkout Session.
 */
export async function resolveActiveTemplatePromoCode(rawCode: string | null | undefined): Promise<{
  promotionCodeId: string;
  code: string;
} | null> {
  const normalized = (rawCode || "").trim().toUpperCase();
  if (!normalized || !CREDIT_CODE_PATTERN.test(normalized)) {
    return null;
  }

  try {
    const client = stripe();
    if (!client.promotionCodes?.list) {
      return null;
    }

    const list = await client.promotionCodes.list({ code: normalized, active: true, limit: 1 });
    const promo = list.data[0];
    if (!promo || !promo.active) return null;

    const nowUnix = Math.floor(Date.now() / 1000);
    if (promo.expires_at && promo.expires_at <= nowUnix) return null;
    if (promo.max_redemptions && promo.times_redeemed >= promo.max_redemptions) return null;

    return {
      promotionCodeId: promo.id,
      code: promo.code,
    };
  } catch {
    return null;
  }
}
