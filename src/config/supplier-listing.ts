import { z } from "zod";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";

export const SUPPLIER_PRIVACY_POLICY_VERSION = "2026-12-v1";

export type PaidListingTierCode = "VERIFIED_STANDARD" | "VERIFIED_PROFILE";
export type SupplierListingTierCode = "FREE_QUEUE" | PaidListingTierCode;

export const FACTORY_PHOTO_CATEGORIES = [
  "Production Line",
  "QC & Testing Lab",
  "Warehouse & Packing",
  "Factory Exterior",
  "Showroom & Samples",
] as const;

export type FactoryImageItem = {
  key?: string;
  url: string;
  category?: string;
  caption?: string;
};

export type FeaturedProductItem = {
  name: string;
  imageUrl?: string;
  imageCaption?: string;
  moq?: string;
  leadTime?: string;
  priceRange?: string;
  customization?: string;
  productUrl?: string;
  summary?: string;
};

export type VerificationDocItem = {
  key: string;
  fileName: string;
  kind: "license" | "certificate";
  label?: string;
};

export const CERTIFICATION_OPTIONS = [
  "ISO 9001",
  "ISO 14001",
  "ISO 13485",
  "ISO 22716",
  "GMPC",
  "BSCI",
  "SEDEX",
  "CE",
  "FCC",
  "UL / ETL",
  "RoHS",
  "REACH",
  "FDA Registered",
  "FSC",
  "OEKO-TEX",
  "UN38.3",
] as const;

export type SupplierListingPlan = {
  code: SupplierListingTierCode;
  name: string;
  nameZh: string;
  badge: string;
  amountUsdCents: number;
  regularAmountUsdCents: number;
  isPaid: boolean;
  turnaround: string;
  maxFactoryImages: number;
  maxFeaturedProducts: number;
  clickableWebsite: boolean;
  indexablePage: boolean;
  summary: string;
  features: string[];
};

export const SUPPLIER_LISTING_PLANS: Record<SupplierListingTierCode, SupplierListingPlan> = {
  FREE_QUEUE: {
    code: "FREE_QUEUE",
    name: "Free Editorial Queue",
    nameZh: "免费编辑候选池",
    badge: "Slow Queue",
    amountUsdCents: 0,
    regularAmountUsdCents: 0,
    isPaid: false,
    turnaround: "60-90 days (not guaranteed)",
    maxFactoryImages: 0,
    maxFeaturedProducts: 0,
    clickableWebsite: false,
    indexablePage: false,
    summary:
      "Submit basic corporate identifiers for periodic editorial consideration without clickable external links or dedicated SEO indexing.",
    features: [
      "Company name, city & industry logged for periodic editorial review",
      "60-90 day unscheduled queue (inclusion not guaranteed)",
      "Text-only baseline entry — no clickable official website link",
      "No factory photos, product cards, or public contact options",
    ],
  },
  VERIFIED_STANDARD: {
    code: "VERIFIED_STANDARD",
    name: "Verified Standard Listing",
    nameZh: "快速工商核验收录",
    badge: "Early Bird · Save $30",
    amountUsdCents: 3900,
    regularAmountUsdCents: 6900,
    isPaid: true,
    turnaround: "Reviewed within 48 hours",
    maxFactoryImages: 0,
    maxFeaturedProducts: 0,
    clickableWebsite: true,
    indexablePage: true,
    summary:
      "Fast-track 18-digit USCC & official domain verification with a crawlable official website link and indexable manufacturer profile.",
    features: [
      "48-hour manual USCC & official website consistency review",
      "Clickable, crawlable official website link (no nofollow)",
      "Google-indexable manufacturer page at /manufacturers/[slug]",
      "Listed in matching City & Industry directories with Identity Reviewed badge",
      "Optional self-managed public business contact (strictly opt-in, withdraw anytime)",
      "Single 1-year payment ($39 early bird / $69 regular — no auto-renewal surprises)",
    ],
  },
  VERIFIED_PROFILE: {
    code: "VERIFIED_PROFILE",
    name: "Verified Manufacturer Profile",
    nameZh: "深度英文厂商主页",
    badge: "Best Value · Save $50",
    amountUsdCents: 9900,
    regularAmountUsdCents: 14900,
    isPaid: true,
    turnaround: "Reviewed within 48 hours",
    maxFactoryImages: 10,
    maxFeaturedProducts: 10,
    clickableWebsite: true,
    indexablePage: true,
    summary:
      "Full English manufacturer showcase with company logo, up to 10 factory photos, 10 featured products, export markets, and certifications.",
    features: [
      "Everything in Verified Standard Listing ($39 early bird)",
      "Company Logo + extended English capability & production overview",
      "Up to 10 factory & workshop photos hosted on global CDN",
      "Up to 10 featured product cards with MOQ & lead time specs",
      "Structured export markets, trade modes (OEM/ODM) & certifications",
      "Highlighted in Verified Manufacturers block on matching City & Industry pages",
      "Optional self-managed public business contact (strictly opt-in, withdraw anytime)",
      "Single 1-year payment ($99 early bird / $149 regular — no auto-renewal surprises)",
    ],
  },
};

export function getPaidListingPlan(code: string): SupplierListingPlan | null {
  if (code === "VERIFIED_STANDARD" || code === "VERIFIED_PROFILE") {
    return SUPPLIER_LISTING_PLANS[code];
  }
  return null;
}

export const EXPORT_MARKET_OPTIONS = [
  "North America",
  "Western Europe",
  "Northern Europe",
  "United Kingdom",
  "Australia & New Zealand",
  "Japan & South Korea",
  "Southeast Asia",
  "Middle East",
  "Latin America",
  "Africa",
] as const;

export const TRADE_MODE_OPTIONS = [
  "OEM",
  "ODM",
  "OBM / Private Label",
  "Ready-to-Ship Wholesale",
  "Contract Manufacturing",
] as const;

export const COMPANY_TYPE_OPTIONS = [
  "Direct Manufacturer / Factory",
  "Manufacturer & Trading Combined",
  "Export Trading Company",
] as const;

export const COMPANY_SIZE_OPTIONS = [
  "1-50 Employees",
  "51-100 Employees",
  "101-300 Employees",
  "301-1000 Employees",
  "1000+ Employees",
] as const;

export function normalizeWebsiteDomain(rawUrl?: string | null): { url: string | null; domain: string | null } {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return { url: null, domain: null };
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return { url: null, domain: null };
    }
    const domain = parsed.hostname.toLowerCase().replace(/^www\./, "");
    return { url: parsed.toString(), domain };
  } catch {
    return { url: null, domain: null };
  }
}

export function maskUsccForPublic(uscc?: string | null): string | null {
  if (!uscc || uscc.length < 8) return null;
  return `${uscc.slice(0, 6)}********${uscc.slice(-4)}`;
}

export function hasAnyPublicContact(input: {
  publicContactLabel?: string | null;
  publicContactRole?: string | null;
  publicSalesEmail?: string | null;
  publicPhone?: string | null;
  publicWhatsapp?: string | null;
}): boolean {
  return Boolean(
    input.publicContactLabel?.trim() ||
      input.publicContactRole?.trim() ||
      input.publicSalesEmail?.trim() ||
      input.publicPhone?.trim() ||
      input.publicWhatsapp?.trim(),
  );
}

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined));

export const freeQueueSchema = z.object({
  companyNameCn: z.string().trim().min(2, "Chinese company name is required").max(160),
  companyNameEn: z.string().trim().min(2, "English company name is required").max(180),
  uscc: z
    .string()
    .trim()
    .min(18, "Enter a valid 18-character USCC")
    .max(30)
    .refine((val) => decodeChineseUscc(val).overallValid, {
      message: "Invalid 18-digit Unified Social Credit Code (GB 32100-2015 checksum failed)",
    }),
  officialWebsiteUrl: z
    .string()
    .trim()
    .min(4, "Official website URL is required")
    .max(300)
    .refine((val) => Boolean(normalizeWebsiteDomain(val).domain), {
      message: "Please enter a valid company website URL",
    }),
  city: z.string().trim().min(2).max(80),
  province: optionalTrimmed(80),
  industryName: z.string().trim().min(2).max(120),
  billingEmail: z.string().trim().email("Valid business notification email is required").max(180),
  mainProductsText: optionalTrimmed(500),
  companyAuthConfirmed: z.literal(true, {
    error: "Please confirm you are authorized to submit this company information.",
  }),
  privacyPolicyAccepted: z.literal(true, {
    error: "Please accept the Privacy Policy.",
  }),
  website: z.string().optional(), // honeypot
  startedAt: z.union([z.string(), z.number()]).optional(),
});

export const factoryImageSchema = z.object({
  key: z.string().trim().max(300).optional(),
  url: z.string().trim().url().max(600),
  category: optionalTrimmed(60),
  caption: z.string().trim().max(240).optional(),
});

export const featuredProductSchema = z.object({
  name: z.string().trim().min(1).max(120),
  imageUrl: z
    .string()
    .trim()
    .max(600)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  imageCaption: optionalTrimmed(180),
  moq: optionalTrimmed(60),
  leadTime: optionalTrimmed(60),
  priceRange: optionalTrimmed(80),
  customization: optionalTrimmed(120),
  productUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => {
      if (!v) return undefined;
      return normalizeWebsiteDomain(v).url || undefined;
    }),
  summary: optionalTrimmed(400),
});

export const verificationDocSchema = z.object({
  key: z.string().trim().min(3).max(300),
  fileName: z.string().trim().min(1).max(180),
  kind: z.enum(["license", "certificate"]),
  label: optionalTrimmed(100),
});

export const onboardingSubmitSchema = z
  .object({
    sessionId: optionalTrimmed(200),
    manageToken: optionalTrimmed(200),
    companyNameCn: z.string().trim().min(2, "Chinese legal company name is required").max(160),
    companyNameEn: z.string().trim().min(2, "English company name is required").max(180),
    uscc: z
      .string()
      .trim()
      .min(18, "18-digit USCC is required")
      .max(30)
      .refine((val) => decodeChineseUscc(val).overallValid, {
        message: "18-digit Unified Social Credit Code failed GB 32100-2015 check digit verification",
      }),
    officialWebsiteUrl: z
      .string()
      .trim()
      .min(4, "Official website URL is required")
      .max(300)
      .refine((val) => Boolean(normalizeWebsiteDomain(val).domain), {
        message: "Please enter a valid official website URL (e.g. https://www.example.com)",
      }),
    province: z.string().trim().min(2, "Province is required").max(80),
    city: z.string().trim().min(2, "City is required").max(80),
    registeredAddressEn: optionalTrimmed(260),
    industryName: z.string().trim().min(2, "Primary industry is required").max(120),
    companyTypeEn: optionalTrimmed(80),
    companySizeEn: optionalTrimmed(60),
    foundedYear: z
      .union([z.number().int().min(1949).max(2026), z.string().trim()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === "") return undefined;
        const n = typeof val === "number" ? val : Number.parseInt(val, 10);
        return Number.isFinite(n) && n >= 1949 && n <= 2026 ? n : undefined;
      }),
    registeredCapital: optionalTrimmed(80),
    tradeModes: z.array(z.string().trim().max(60)).max(8).optional().default([]),
    mainProductsText: z.string().trim().min(5, "Please describe your main products").max(1200),
    productKeywordsEn: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
    companyBioEn: optionalTrimmed(3000),
    exportMarkets: z.array(z.string().trim().max(60)).max(12).optional().default([]),
    certifications: z.array(z.string().trim().max(60)).max(20).optional().default([]),
    logoUrl: z
      .string()
      .trim()
      .max(600)
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined)),
    factoryImages: z.array(factoryImageSchema).max(10).optional().default([]),
    featuredProducts: z.array(featuredProductSchema).max(10).optional().default([]),
    licensePrivateFileKey: optionalTrimmed(300),
    verificationDocs: z.array(verificationDocSchema).max(8).optional().default([]),

    // Strictly optional public business contact fields
    publicContactLabel: optionalTrimmed(100),
    publicContactRole: optionalTrimmed(100),
    publicSalesEmail: z
      .string()
      .trim()
      .max(180)
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined))
      .refine((v) => !v || z.string().email().safeParse(v).success, {
        message: "Public sales email must be a valid email address",
      }),
    publicPhone: optionalTrimmed(50),
    publicWhatsapp: optionalTrimmed(50),

    // Independent compliance consents
    companyAuthConfirmed: z.literal(true, {
      error: "Please confirm you are authorized to submit this company profile and media.",
    }),
    privacyPolicyAccepted: z.literal(true, {
      error: "Please read and accept the Privacy Policy.",
    }),
    contactDisplayConsent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    const anyContact = hasAnyPublicContact(data);
    if (anyContact && !data.contactDisplayConsent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactDisplayConsent"],
        message:
          "You entered optional contact information. Please check the separate public display consent box, or leave all contact fields blank.",
      });
    }
  });

export const manageContactSchema = z
  .object({
    token: z.string().trim().min(16).max(200),
    action: z.enum(["UPDATE_CONTACT", "WITHDRAW_CONTACT"]),
    publicContactLabel: optionalTrimmed(100),
    publicContactRole: optionalTrimmed(100),
    publicSalesEmail: z
      .string()
      .trim()
      .max(180)
      .optional()
      .transform((v) => (v && v.length > 0 ? v : undefined))
      .refine((v) => !v || z.string().email().safeParse(v).success, {
        message: "Public sales email must be a valid email address",
      }),
    publicPhone: optionalTrimmed(50),
    publicWhatsapp: optionalTrimmed(50),
    contactDisplayConsent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.action === "UPDATE_CONTACT" && hasAnyPublicContact(data) && !data.contactDisplayConsent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactDisplayConsent"],
        message: "Separate public display consent is required to publish contact information.",
      });
    }
  });

export const adminReviewSchema = z.object({
  decision: z.enum(["APPROVE", "REQUEST_CHANGES", "REJECT"]),
  existingSupplierId: optionalTrimmed(100),
  certificationsVerified: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  reviewNotes: optionalTrimmed(2000),
  rejectionReason: optionalTrimmed(1000),
  customSlug: optionalTrimmed(160),
  seoTitle: optionalTrimmed(160),
  seoDescription: optionalTrimmed(320),
});
