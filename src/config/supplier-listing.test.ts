import { describe, expect, it } from "vitest";
import {
  manageContactSchema,
  onboardingSubmitSchema,
  SUPPLIER_LISTING_PLANS,
} from "./supplier-listing";

const VALID_USCC = "91330402MAD7BDPCX7";

const BASE_ONBOARDING_INPUT = {
  companyNameCn: "宁波金蒂化妆品有限公司",
  companyNameEn: "Ningbo Jind Cosmetics Ltd.",
  uscc: VALID_USCC,
  officialWebsiteUrl: "https://www.jindcosmetics.com/",
  province: "Zhejiang",
  city: "Ningbo",
  industryName: "Cosmetics & Personal Care",
  mainProductsText: "OEM and ODM color cosmetics, lipsticks, and eyeshadow palettes.",
  companyAuthConfirmed: true as const,
  privacyPolicyAccepted: true as const,
};

describe("supplier-listing config & compliance validation", () => {
  it("exposes confirmed early-bird/regular pricing and crawlable website links for both paid tiers", () => {
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_STANDARD.amountUsdCents).toBe(3900);
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_STANDARD.regularAmountUsdCents).toBe(6900);
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_STANDARD.clickableWebsite).toBe(true);

    expect(SUPPLIER_LISTING_PLANS.VERIFIED_PROFILE.amountUsdCents).toBe(9900);
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_PROFILE.regularAmountUsdCents).toBe(14900);
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_PROFILE.clickableWebsite).toBe(true);
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_PROFILE.maxFactoryImages).toBe(10);
    expect(SUPPLIER_LISTING_PLANS.VERIFIED_PROFILE.maxFeaturedProducts).toBe(10);
  });

  it("allows onboarding submission with zero optional contact fields and no contact consent", () => {
    const parsed = onboardingSubmitSchema.safeParse({
      ...BASE_ONBOARDING_INPUT,
      contactDisplayConsent: false,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects onboarding submission when optional contact info is entered without separate public display consent", () => {
    const parsed = onboardingSubmitSchema.safeParse({
      ...BASE_ONBOARDING_INPUT,
      publicSalesEmail: "sales@jindcosmetics.com",
      contactDisplayConsent: false,
    });
    expect(parsed.success).toBe(false);
  });

  it("allows onboarding submission when optional contact info is entered with explicit public display consent", () => {
    const parsed = onboardingSubmitSchema.safeParse({
      ...BASE_ONBOARDING_INPUT,
      publicSalesEmail: "sales@jindcosmetics.com",
      publicContactLabel: "Export Team",
      contactDisplayConsent: true,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid USCC check digit", () => {
    const parsed = onboardingSubmitSchema.safeParse({
      ...BASE_ONBOARDING_INPUT,
      uscc: "91330402MAD7BDPCX8",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows one-click contact withdrawal without requiring consent", () => {
    const parsed = manageContactSchema.safeParse({
      token: "abcdefghijklmnop123456",
      action: "WITHDRAW_CONTACT",
    });
    expect(parsed.success).toBe(true);
  });
});
