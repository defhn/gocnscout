import type { ManualReviewPackageCode } from "@/server/analysis/contract";

export type ManualReviewPackage = {
  code: ManualReviewPackageCode;
  name: string;
  shortName: string;
  amountUsdCents: number;
  supplierSlots: 1 | 3;
  delivery: string;
  description: string;
  features: string[];
};

export type QuickCheckPackageCode = "BASIC_IDENTITY_39" | "RISK_SCREENING_89";

export type QuickCheckPackage = {
  code: QuickCheckPackageCode;
  name: string;
  shortName: string;
  tagline: string;
  amountUsdCents: number;
  supplierSlots: 1;
  delivery: string;
  pdfPages: string;
  description: string;
  features: string[];
};

export type ManualReviewComparisonRow = {
  feature: string;
  basic39: string;
  risk89: string;
  identity: string;
  decision: string;
};

const BASIC_IDENTITY_39_FEATURES = [
  "Official Chinese Business Registry confirmation (public registry data, not a scanned license copy): exact Chinese legal entity name, 18-digit Unified Social Credit Code (USCC), and English/Chinese registered address",
  "Core corporate profile: legal representative, registered capital, establishment date, current operating status (active / deregistration / revoked), and official business scope (manufacturer vs. trading company keywords)",
  "Source & verification date: official Chinese registry query date and concise 1-2 page English PDF confirmation",
];

const RISK_SCREENING_89_FEATURES = [
  "Everything in Basic Identity Check ($39)",
  "Shareholder & change history: current shareholders/equity split plus historical legal representative and shareholder change records",
  "Court litigation & credit risk screen: public court lawsuit records (plaintiff vs. defendant summary), active/historical court enforcement orders (被执行人), and dishonest judgment debtor records (失信被执行人)",
  "Regulatory & compliance flags: administrative penalties and official business abnormality records (经营异常)",
  "Structured 5-8 page English PDF Risk Screening Report with plain-English risk summary and follow-up questions before paying a deposit",
];

export const QUICK_CHECK_PACKAGES: QuickCheckPackage[] = [
  {
    code: "BASIC_IDENTITY_39",
    name: "Basic Identity Check",
    shortName: "Basic Identity ($39)",
    tagline: "Know Who You Are Doing Business With",
    amountUsdCents: 3900,
    supplierSlots: 1,
    delivery: "Delivered within 12-24 hours",
    pdfPages: "1-2 page PDF",
    description:
      "Fast official Chinese registry identity confirmation (exact Chinese name, USCC, registered address, legal rep, status, and business scope) for one supplier.",
    features: BASIC_IDENTITY_39_FEATURES,
  },
  {
    code: "RISK_SCREENING_89",
    name: "Supplier Risk Screening",
    shortName: "Risk Screening ($89)",
    tagline: "Check the Risks Before You Pay",
    amountUsdCents: 8900,
    supplierSlots: 1,
    delivery: "Delivered within 24 hours",
    pdfPages: "5-8 page PDF",
    description:
      "Pre-deposit Chinese public risk screening covering lawsuits, court enforcements, dishonest debtor status, shareholder changes, penalties, and abnormalities for one supplier.",
    features: RISK_SCREENING_89_FEATURES,
  },
];

export function getQuickCheckPackage(code: string): QuickCheckPackage | null {
  return QUICK_CHECK_PACKAGES.find((item) => item.code === code) ?? null;
}

const IDENTITY_CHECK_FEATURES = [
  "Company identity check (public registry data, not a scanned license copy): company name / legal entity name, registration number / unified social credit code, registered address (text), legal representative, registered capital (and paid-in capital when disclosed), establishment date / establishment year, registration status / business status (including deregistration / simplified cancellation notices), business scope, and import/export-related fields when available",
  "Alibaba / website consistency check (when a website or B2B store link is provided or publicly listed): store name, company name, address, contact details, product category, and whether the business scope broadly matches the target product — explicitly noting when no official website exists",
  "Basic risk screen: business abnormality, serious violation, dishonest judgment debtor / enforcement records (current & historical), administrative penalty, deregistration flags, and obvious litigation-risk signals",
  "Website and public footprint check (when publicly available): whether the official site is reachable, whether ICP / site owner signals match the company, whether the product line is consistent, and whether public contact details look reasonable",
  "Short human conclusion: initial confidence, main risk points, and documents the buyer should request directly from the supplier before payment (e.g. stamped business license, bank beneficiary confirmation, and overseas product test reports)",
];

const DECISION_REVIEW_FEATURES = [
  "Everything in Supplier Identity Check",
  "Ownership and control judgment: shareholder structure, group / subsidiary signals, possible entity-mixing risk (including related entities sharing phone/email), and historical shareholder / representative / address / capital changes",
  "Legal and operating-risk interpretation: litigation types (plaintiff vs defendant), hearing trends, enforcement / dishonest debtor risk (current & historical), administrative penalties, chattel mortgages, guarantees, equity pledge, labor arbitrations, and business abnormality signals",
  "Operating capability check: domestic Chinese public certificates & status (valid / revoked / expired, e.g. ISO / customs exporter registration), administrative licenses, import/export credit, tax & environmental credit ratings, tender / recruitment / business activity, insured employee count, and scale signals",
  "IP and brand signal check: trademarks (valid vs invalid), patents (active vs terminated for unpaid annuity), software copyrights, website filings, standards information, and whether IP signals support the supplier's product claims",
  "Social / content platform judgment: Xiaohongshu, Douyin, and Zhihu public signals checked manually when available",
  "Buyer decision advice: whether to contact, request samples, or pause, plus tailored RFQ questions, document request list (business license scan, bank account proof, overseas CE/FCC/FDA test reports), and payment-before-order notes",
];

export const MANUAL_REVIEW_PACKAGES: ManualReviewPackage[] = [
  {
    code: "IDENTITY_SINGLE",
    name: "Supplier Identity Check",
    shortName: "Identity Check",
    amountUsdCents: 14900,
    supplierSlots: 1,
    delivery: "Delivered within 24-48 hours",
    description:
      "Pure online desk research on Chinese public corporate & credit records for one supplier. (No on-site visits, phone calls, bank-account checks, or overseas lab-certificate audits).",
    features: IDENTITY_CHECK_FEATURES,
  },
  {
    code: "IDENTITY_BUNDLE",
    name: "Supplier Identity Check - 3 Suppliers",
    shortName: "3 Identity Checks",
    amountUsdCents: 39900,
    supplierSlots: 3,
    delivery: "Delivered within 24-48 hours",
    description: "Pure online desk research & public record verification for up to three supplier targets.",
    features: [
      "Up to three company profiles or B2B store links reviewed",
      ...IDENTITY_CHECK_FEATURES,
    ],
  },
  {
    code: "DECISION_SINGLE",
    name: "Buyer Decision Review",
    shortName: "Decision Review",
    amountUsdCents: 24900,
    supplierSlots: 1,
    delivery: "Delivered within 24-48 hours",
    description:
      "Deep online desk research across Chinese corporate, court, mortgage, IP, domestic certificate, and social signals before payment. (No phone calls, on-site visits, bank checks, or overseas certificate audits).",
    features: DECISION_REVIEW_FEATURES,
  },
  {
    code: "DECISION_BUNDLE",
    name: "Buyer Decision Review - 3 Suppliers",
    shortName: "3 Decision Reviews",
    amountUsdCents: 49900,
    supplierSlots: 3,
    delivery: "Delivered within 24-48 hours",
    description: "Deep online desk research & risk interpretation for up to three supplier targets.",
    features: [
      "Up to three suppliers reviewed via multi-source Chinese public data",
      ...DECISION_REVIEW_FEATURES,
    ],
  },
];

export const SINGLE_SUPPLIER_MANUAL_REVIEW_PACKAGES = MANUAL_REVIEW_PACKAGES.filter((pkg) => pkg.supplierSlots === 1);

export const MANUAL_REVIEW_COMPARISON_ROWS: ManualReviewComparisonRow[] = [
  {
    feature: "Best for",
    basic39: "Stage 1 — Early shortlisting (before first contact): confirming a supplier is a real registered Chinese entity and factory vs. trading scope.",
    risk89: "Stage 2 — Comparing quotes & before sampling: checking lawsuits, court enforcements, dishonest debtor flags, and shareholder changes before sample or trial orders.",
    identity: "Stage 3 — Before first production deposit: cross-checking Alibaba storefront / website claims against official registry, contact details, and public risk signals.",
    decision: "Stage 4 — Custom tooling, OEM contracts & final supplier selection: deep go/no-go due diligence before mold fees, major deposits, or long-term partnerships.",
  },
  {
    feature: "Company identity fields",
    basic39:
      "Exact Chinese legal name, 18-digit USCC, registered address (EN/CN), legal representative, registered capital, establishment date, operating status, and business scope.",
    risk89: "Included (all Basic Identity fields + source query date).",
    identity:
      "Included, plus paid-in capital (when disclosed), deregistration / simplified cancellation notices, and import/export registration fields when available.",
    decision: "Included, plus full interpretation against buyer risk and manufacturer vs. trader positioning.",
  },
  {
    feature: "Alibaba / website consistency",
    basic39: "Not included.",
    risk89: "Not included.",
    identity:
      "When a website or B2B store link is provided/public: store name, company name, address, contact details, product category, and business-scope fit (noting clearly if no official site exists).",
    decision:
      "Included, plus judgment on entity-mixing, related companies sharing phone/email, and whether the supplier looks like a factory, brand owner, or trading desk.",
  },
  {
    feature: "Basic risk screen",
    basic39: "Operating status only (active / deregistered / revoked).",
    risk89:
      "Court lawsuits (plaintiff vs. defendant), court enforcement / dishonest debtor records, administrative penalties, and business abnormality records.",
    identity:
      "Business abnormality, serious violation, deregistration notices, dishonest debtor / enforcement records, administrative penalty, and obvious litigation-risk signals.",
    decision:
      "Included, with human interpretation of severity (current & historical) and whether the risk affects sampling, prepayment, or long-term cooperation.",
  },
  {
    feature: "Ownership and control",
    basic39: "Not included.",
    risk89: "Current shareholders/equity split and historical legal representative / shareholder change records.",
    identity: "Not included beyond basic public identity fields.",
    decision:
      "Shareholder structure, group / subsidiary / branch signals, related entities sharing phone/email (entity-mixing risk), and historical shareholder / representative / capital / address changes.",
  },
  {
    feature: "Legal and operating-risk interpretation",
    basic39: "Not included.",
    risk89: "Concise commercial risk summary explaining lawsuit volume, enforcement flags, and key questions to ask before deposit.",
    identity: "Basic obvious-risk screen & initial human confidence verdict.",
    decision:
      "Litigation types (plaintiff vs defendant), hearing trends, current & historical enforcement / dishonest debtor risk, administrative penalties, chattel mortgages, guarantees, equity pledge, labor arbitrations, and deregistration flags.",
  },
  {
    feature: "Operating capability",
    basic39: "Not included.",
    risk89: "Not included.",
    identity: "Public website reachability, ICP owner match, and basic public footprint.",
    decision:
      "Domestic Chinese public certificates & valid/revoked/expired status (ISO / customs), administrative licenses, tax/environmental/customs credit ratings, recruitment activity, insured employee count, and scale signals.",
  },
  {
    feature: "IP and brand signals",
    basic39: "Not included.",
    risk89: "Not included.",
    identity: "Not included as a deep review.",
    decision:
      "Trademarks (valid vs invalid), patents (active vs terminated for unpaid annuity), software copyrights, website ICP filings, standards information, and whether IP signals support product claims.",
  },
  {
    feature: "Social / content platforms",
    basic39: "Not included.",
    risk89: "Not included.",
    identity: "Not included.",
    decision: "Xiaohongshu, Douyin, and Zhihu public signals checked manually when available.",
  },
  {
    feature: "Buyer decision output",
    basic39: "1-2 page English PDF Identity Confirmation (delivered in 12-24 hours).",
    risk89: "5-8 page English PDF Risk Screening Report with plain-English risk summary & pre-deposit questions (24 hours).",
    identity:
      "9-page English PDF report with initial confidence, main risk points, and documents to request from the supplier (24-48 hours).",
    decision:
      "14-page English PDF report with contact / request sample / pause recommendation, tailored RFQ questions, supplier document request list, and payment-before-order risk notes (24-48 hours).",
  },
];

export function getManualReviewPackage(code: string): ManualReviewPackage {
  const pkg = MANUAL_REVIEW_PACKAGES.find((item) => item.code === code);
  if (!pkg) {
    throw new Error(`Unknown manual review package: ${code}`);
  }
  return pkg;
}

export const SUPPLIER_QUANTITY_OPTIONS = [1, 2, 3, 4, 5] as const;
export type SupplierQuantity = (typeof SUPPLIER_QUANTITY_OPTIONS)[number];
export type TieredVerificationCode =
  | "BASIC_IDENTITY_39"
  | "RISK_SCREENING_89"
  | "IDENTITY_SINGLE"
  | "DECISION_SINGLE";

export const TIERED_VERIFICATION_PRICES_CENTS: Record<
  TieredVerificationCode,
  Record<SupplierQuantity, number>
> = {
  BASIC_IDENTITY_39: {
    1: 3900,
    2: 6900,
    3: 9900,
    4: 12900,
    5: 14900,
  },
  RISK_SCREENING_89: {
    1: 8900,
    2: 15900,
    3: 22900,
    4: 28900,
    5: 34900,
  },
  IDENTITY_SINGLE: {
    1: 14900,
    2: 26900,
    3: 39900,
    4: 49900,
    5: 59900,
  },
  DECISION_SINGLE: {
    1: 24900,
    2: 39900,
    3: 49900,
    4: 59900,
    5: 69900,
  },
};

export function normalizeSupplierQuantity(raw?: string | number | null): SupplierQuantity {
  const parsed = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? ""), 10);
  if (parsed === 2 || parsed === 3 || parsed === 4 || parsed === 5) {
    return parsed;
  }
  return 1;
}

export function getTieredVerificationPrice(code: TieredVerificationCode, rawCount?: string | number | null) {
  const count = normalizeSupplierQuantity(rawCount);
  const table = TIERED_VERIFICATION_PRICES_CENTS[code];
  const singleUsdCents = table[1];
  const totalUsdCents = table[count];
  const regularUsdCents = singleUsdCents * count;
  const savingsUsdCents = Math.max(0, regularUsdCents - totalUsdCents);
  const unitUsdCents = Math.round(totalUsdCents / count);

  return {
    count,
    singleUsdCents,
    totalUsdCents,
    regularUsdCents,
    savingsUsdCents,
    unitUsdCents,
  };
}

export function inferSupplierSlotsFromAmount(packageCode: string, amountUsdCents?: number | null): number {
  if (packageCode === "IDENTITY_BUNDLE" || packageCode === "DECISION_BUNDLE") {
    return 3;
  }
  if (
    (packageCode === "IDENTITY_SINGLE" || packageCode === "DECISION_SINGLE") &&
    typeof amountUsdCents === "number"
  ) {
    const table = TIERED_VERIFICATION_PRICES_CENTS[packageCode];
    for (const qty of SUPPLIER_QUANTITY_OPTIONS) {
      if (table[qty] === amountUsdCents) {
        return qty;
      }
    }
  }
  return 1;
}
