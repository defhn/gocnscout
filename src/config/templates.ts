import crypto from "node:crypto";

export type TemplateCode =
  | "LANDED_COST_RFQ"
  | "SELF_VETTING_KIT"
  | "PRE_DEPOSIT_PACK"
  | "ALL_IN_ONE_VAULT";

export interface DiyTemplateProduct {
  code: TemplateCode;
  name: string;
  shortName: string;
  stageTag: string;
  amountUsdCents: number;
  compareAtUsdCents?: number;
  recommended?: boolean;
  summary: string;
  formats: string;
  previewImage: string;
  zipFileName: string;
  includedFiles: string[];
  upsellNote: string;
}

export const TEMPLATE_CREDIT_WINDOW_DAYS = 14;
export const TEMPLATE_CREDIT_MIN_ORDER_CENTS = 14900;

export const DIY_TEMPLATES: Record<TemplateCode, DiyTemplateProduct> = {
  LANDED_COST_RFQ: {
    code: "LANDED_COST_RFQ",
    name: "China Landed Cost & Bilingual RFQ Kit",
    shortName: "Landed Cost & RFQ Kit",
    stageTag: "Stage 1 · Quotes & Margin Comparison",
    amountUsdCents: 1900,
    summary:
      "Compare 5 suppliers apples-to-apples across EXW/FOB/DDP, allocate multi-SKU freight by CBM, stress-test tariff shocks, and send idiomatic bilingual RFQs.",
    formats: "Excel / Google Sheets (.xlsx) + Editable Word (.docx)",
    previewImage: "/templates/previews/kit1-landed-cost.webp",
    zipFileName: "gocnscout-kit1-landed-cost-rfq.zip",
    includedFiles: [
      "01-China-Landed-Cost-and-Quote-Matrix.xlsx (5-Supplier Matrix + Multi-SKU CBM/Tariff Allocator, zero macros)",
      "02-Bilingual-RFQ-and-Negotiation-Scripts.docx (3-Tier MOQ Bilingual RFQ + 4 trap-testing scripts)",
    ],
    upsellNote:
      "100% of your $19 is automatically credited toward any $149 / $249 / $499 GoCNScout human verification within 14 days.",
  },
  SELF_VETTING_KIT: {
    code: "SELF_VETTING_KIT",
    name: "China Supplier Self-Vetting & Fake-Factory Red-Flag Kit",
    shortName: "Self-Vetting Red-Flag Kit",
    stageTag: "Stage 2 · Pre-Sample Screening",
    amountUsdCents: 2900,
    summary:
      "Read any Chinese Business License in 5 minutes without speaking Chinese, spot trading-only scopes, run an uncut 20-minute live video factory audit, and score 5 factories.",
    formats: "Excel/Sheets (.xlsx) + Visual PDF Guide + Word (.docx)",
    previewImage: "/templates/previews/kit2-license-anatomy.webp",
    zipFileName: "gocnscout-kit2-self-vetting-redflag.zip",
    includedFiles: [
      "01-5-Supplier-Vetting-Scorecard.xlsx (Section A DIY + Section B Registry Scorecard + 18-digit USCC check)",
      "02-Chinese-Business-License-Anatomy-Guide.pdf (5-page visual field guide + scope verb & legal status decoder)",
      "03-Live-Video-Audit-and-Document-Request-Scripts.docx (6-checkpoint live video SOP + bilingual scripts)",
    ],
    upsellNote:
      "100% of your $29 is automatically credited toward a $149 Identity Check (pay $120) or $249 Decision Review (pay $220) within 14 days.",
  },
  PRE_DEPOSIT_PACK: {
    code: "PRE_DEPOSIT_PACK",
    name: "Pre-Deposit Bilingual PO, Spec Lock & Payment Safeguard Pack",
    shortName: "Pre-Deposit Defense Pack",
    stageTag: "Stage 3 · Before 30% Deposit",
    amountUsdCents: 3900,
    summary:
      "Lock specs, tolerances, AQL 2.5/4.0 inspection terms, golden samples, red company chops, and HK/third-party Payment Authorization Letters before wiring your 30% deposit.",
    formats: "Editable Word (.docx) + Excel AQL Sheet (.xlsx) + Visual PDF",
    previewImage: "/templates/previews/kit3-chop-defense.webp",
    zipFileName: "gocnscout-kit3-pre-deposit-defense.zip",
    includedFiles: [
      "01-Bilingual-Master-PO-and-Safeguard-Docs.docx (Bilingual PO, Golden Sample Sign-Off, Tooling Letter, 1-Page HK Payment Auth Letter)",
      "02-Product-Spec-and-AQL-Inspection-Sheet.xlsx (Quantifiable Spec Annex + ISO 2859-1 AQL 2.5/4.0 Lookup)",
      "03-Pre-Deposit-12-Step-Defense-and-Pushback-Playbook.pdf (12-step checklist, Red Chop visual guide, 5 pushback counters)",
    ],
    upsellNote:
      "100% of your $39 is automatically credited toward a $249 Buyer Decision Review (pay only $210) within 14 days.",
  },
  ALL_IN_ONE_VAULT: {
    code: "ALL_IN_ONE_VAULT",
    name: "China Pre-Deposit Sourcing & Vetting Vault (All 3 Kits)",
    shortName: "All-in-One Vault (All 3 Kits)",
    stageTag: "Best Value · Save $38 (44% Off)",
    amountUsdCents: 4900,
    compareAtUsdCents: 8700,
    recommended: true,
    summary:
      "Every single Excel calculator, bilingual Word contract/RFQ template, visual Chinese license & chop PDF guide, and the 4-Stage Sourcing Roadmap — plus $49 full 14-day upgrade credit.",
    formats: "All 3 Kits (8 Files: .xlsx + .docx + .pdf) + Start-Here Roadmap (9 Files Total)",
    previewImage: "/templates/previews/bundle-roadmap.webp",
    zipFileName: "gocnscout-all-in-one-vetting-vault.zip",
    includedFiles: [
      "00-Start-Here-Sourcing-Roadmap.pdf (1-page executive workflow from first quote to safe deposit)",
      "Complete Kit 1: Landed Cost & Bilingual RFQ Kit ($19 value)",
      "Complete Kit 2: Self-Vetting & Fake-Factory Red-Flag Kit ($29 value)",
      "Complete Kit 3: Pre-Deposit Bilingual PO, Spec Lock & Payment Safeguard Pack ($39 value)",
    ],
    upsellNote:
      "100% of your $49 is automatically credited toward a $149 Identity Check (pay $100), $249 Decision Review (pay $200), or $499 Bundle (pay $450) within 14 days.",
  },
};

export const DIY_TEMPLATE_LIST: DiyTemplateProduct[] = [
  DIY_TEMPLATES.LANDED_COST_RFQ,
  DIY_TEMPLATES.SELF_VETTING_KIT,
  DIY_TEMPLATES.PRE_DEPOSIT_PACK,
];

export function getDiyTemplate(code: string): DiyTemplateProduct | null {
  const key = code.toUpperCase() as TemplateCode;
  return DIY_TEMPLATES[key] ?? null;
}

export function buildTemplateCreditCode(sessionId: string): string {
  const hash = crypto.createHash("sha256").update(sessionId).digest("hex").slice(0, 6).toUpperCase();
  return `GCS-14D-${hash}`;
}
