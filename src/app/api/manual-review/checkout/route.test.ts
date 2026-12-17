import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const { createCheckoutRequest, stripeCreate, promoList } = vi.hoisted(() => ({
  createCheckoutRequest: vi.fn(),
  stripeCreate: vi.fn(),
  promoList: vi.fn(),
}));

vi.mock("@/server/manual-review/repository", () => ({
  createManualReviewCheckoutRequest: createCheckoutRequest,
  attachCheckoutSession: vi.fn(),
}));

vi.mock("@/server/stripe", () => ({
  stripe: () => ({
    checkout: {
      sessions: {
        create: stripeCreate,
      },
    },
    promotionCodes: {
      list: promoList,
    },
  }),
}));

describe("manual review checkout", () => {
  beforeEach(() => {
    createCheckoutRequest.mockReset();
    stripeCreate.mockReset();
    promoList.mockReset();
    createCheckoutRequest.mockResolvedValue({ id: "review_123" });
    stripeCreate.mockResolvedValue({ id: "cs_123", url: "https://checkout.stripe.test/session" });
    promoList.mockResolvedValue({ data: [] });
  });

  it("creates a checkout session for a valid manual package with promotion codes enabled", async () => {
    const response = await GET(
      new Request(
        "http://localhost/api/manual-review/checkout?package=DECISION_SINGLE&supplierUrl=https%3A%2F%2Fnewo.m.en.alibaba.com&analysisId=analysis_123",
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://checkout.stripe.test/session");
    expect(createCheckoutRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        packageCode: "DECISION_SINGLE",
        supplierUrl: "https://newo.m.en.alibaba.com/",
        analysisId: "analysis_123",
        amountUsdCents: 24900,
      }),
    );
    expect(stripeCreate).toHaveBeenCalledWith(
      expect.objectContaining({ mode: "payment", allow_promotion_codes: true }),
    );
  });

  it("auto-applies an active 14-day template credit promotion code when provided", async () => {
    promoList.mockResolvedValueOnce({
      data: [
        {
          id: "promo_test_123",
          code: "GCS-14D-AB12CD",
          active: true,
          expires_at: Math.floor(Date.now() / 1000) + 86400,
          max_redemptions: 1,
          times_redeemed: 0,
        },
      ],
    });

    const response = await GET(
      new Request(
        "http://localhost/api/manual-review/checkout?package=DECISION_SINGLE&creditCode=GCS-14D-AB12CD",
      ),
    );

    expect(response.status).toBe(307);
    expect(stripeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        discounts: [{ promotion_code: "promo_test_123" }],
        metadata: expect.objectContaining({
          templateCreditCode: "GCS-14D-AB12CD",
        }),
      }),
    );
  });

  it("creates a dynamic Stripe checkout session directly for $39 and $89 quick-check tiers", async () => {
    const response = await GET(
      new Request("http://localhost/api/manual-review/checkout?package=RISK_SCREENING_89"),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://checkout.stripe.test/session");
    expect(createCheckoutRequest).not.toHaveBeenCalled();
    expect(stripeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        allow_promotion_codes: true,
        metadata: expect.objectContaining({
          kind: "QUICK_CHECK",
          quickPackageCode: "RISK_SCREENING_89",
        }),
      }),
    );
  });

  it("supports tiered multi-supplier bundle pricing when count=2..5 is passed", async () => {
    const quickRes = await GET(
      new Request("http://localhost/api/manual-review/checkout?package=RISK_SCREENING_89&count=2"),
    );
    expect(quickRes.status).toBe(307);
    expect(stripeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          kind: "QUICK_CHECK",
          quickPackageCode: "RISK_SCREENING_89",
          supplierCount: "2",
        }),
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({
              unit_amount: 15900,
            }),
          }),
        ],
      }),
    );

    const decisionRes = await GET(
      new Request("http://localhost/api/manual-review/checkout?package=DECISION_SINGLE&count=2"),
    );
    expect(decisionRes.status).toBe(307);
    expect(createCheckoutRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        packageCode: "DECISION_SINGLE",
        amountUsdCents: 39900,
      }),
    );
  });

  it("rejects unknown packages", async () => {
    const response = await GET(new Request("http://localhost/api/manual-review/checkout?package=NOPE"));
    expect(response.status).toBe(400);
  });
});
