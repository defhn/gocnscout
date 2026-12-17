"use client";

import { useState } from "react";
import { ArrowRight, Check, CreditCard, FileCheck2, Info, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getManualReviewPackage,
  getQuickCheckPackage,
  getTieredVerificationPrice,
  MANUAL_REVIEW_COMPARISON_ROWS,
  SUPPLIER_QUANTITY_OPTIONS,
  type SupplierQuantity,
  type TieredVerificationCode,
} from "@/config/manual-review";
import { STRIPE_CATALOG } from "@/config/pricing";
import { formatUsd } from "@/lib/utils";

const basic39 = getQuickCheckPackage("BASIC_IDENTITY_39")!;
const risk89 = getQuickCheckPackage("RISK_SCREENING_89")!;
const identity149 = getManualReviewPackage("IDENTITY_SINGLE");
const decision249 = getManualReviewPackage("DECISION_SINGLE");
const decisionBundle499 = getManualReviewPackage("DECISION_BUNDLE");

const FOUR_TIERS = [
  {
    code: basic39.code,
    name: basic39.name,
    shortName: "Basic Identity",
    amountUsdCents: basic39.amountUsdCents,
    stageTag: "Stage 1 · Early Shortlisting",
    recommendedStage: "Before first contact — confirm real registered entity vs. trading shell",
    delivery: `${basic39.delivery} · ${basic39.pdfPages}`,
    idealFor:
      "Confirm a Chinese supplier is a real registered company, check exact Chinese name/address, legal rep, active status, and factory vs. trading scope.",
    features: basic39.features,
    popular: false,
    sampleHref: null as string | null,
    sampleLabel: null as string | null,
  },
  {
    code: risk89.code,
    name: risk89.name,
    shortName: "Risk Screening",
    amountUsdCents: risk89.amountUsdCents,
    stageTag: "Stage 2 · Comparing Quotes & Before Sampling",
    recommendedStage: "Before paying sample fees or trial orders — screen lawsuits, blacklists & abnormalities",
    delivery: `${risk89.delivery} · ${risk89.pdfPages}`,
    idealFor:
      "Check lawsuits (plaintiff vs. defendant), court enforcements, dishonest debtor flags, shareholder changes, penalties & abnormalities before wiring funds.",
    features: risk89.features,
    popular: true,
    sampleHref: null as string | null,
    sampleLabel: null as string | null,
  },
  {
    code: identity149.code,
    name: "Factory & Footprint Audit",
    shortName: "Footprint Audit",
    amountUsdCents: identity149.amountUsdCents,
    stageTag: "Stage 3 · Before First Production Deposit",
    recommendedStage: "Before wiring your first production deposit — verify Alibaba/website vs. official registry",
    delivery: `${identity149.delivery} · 9-page PDF`,
    idealFor:
      "Cross-check Alibaba storefront / official website claims against official Chinese registry, contact consistency, import/export fields, and risk verdict.",
    features: identity149.features,
    popular: false,
    sampleHref: "/samples/gocnscout-sample-identity-check-149.pdf",
    sampleLabel: "Preview 9-Page Sample PDF ↗",
  },
  {
    code: decision249.code,
    name: decision249.name,
    shortName: "Decision Review",
    amountUsdCents: decision249.amountUsdCents,
    stageTag: "Stage 4 · Custom Tooling / Final OEM Decision",
    recommendedStage: "Before custom molds, OEM contracts, or final supplier selection — full go/no-go due diligence",
    delivery: `${decision249.delivery} · 14-page PDF`,
    idealFor:
      "Full pre-deposit due diligence: related shell-company trace, chattel mortgages, insured headcount, domestic ISO/patent status, social pulse & RFQ advice.",
    features: decision249.features,
    popular: false,
    sampleHref: "/samples/gocnscout-sample-decision-review-249.pdf",
    sampleLabel: "Preview 14-Page Sample PDF ↗",
  },
] as const;

const BUNDLE_SAVINGS_CENTS = decision249.amountUsdCents * 3 - decisionBundle499.amountUsdCents;

export function HumanVerificationPackages({
  heading = "Four Verification Tiers — Pay Directly & Start in Minutes",
  subtitle = "100% independent buyer-side desk research across official Chinese public registries. Select how many suppliers you want to verify (1–5) to see instant multi-supplier bundle discounts.",
  eyebrow,
  inPageAnchor = false,
}: {
  heading?: string;
  subtitle?: string;
  eyebrow?: string;
  inPageAnchor?: boolean;
}) {
  const [supplierCount, setSupplierCount] = useState<SupplierQuantity>(1);

  function handleSelectInPage(code: string) {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("gocnscout:select-service", { detail: { query: code } }));
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="text-center max-w-3xl mx-auto">
        {eyebrow && (
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-teal-700 mb-2">
            {eyebrow}
          </span>
        )}
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-950">{heading}</h2>
        <p className="mt-2 text-sm md:text-base text-slate-600 leading-relaxed">{subtitle}</p>
      </div>

      {/* Supplier Quantity Selector (1-5 Suppliers) */}
      <div className="mt-8 flex flex-col items-center gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
          How many Chinese suppliers do you want to verify?
        </span>
        <div
          role="group"
          aria-label="Number of suppliers to verify"
          className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/90 p-1.5 shadow-xs"
        >
          {SUPPLIER_QUANTITY_OPTIONS.map((qty) => {
            const active = supplierCount === qty;
            return (
              <button
                key={qty}
                type="button"
                onClick={() => setSupplierCount(qty)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-white hover:text-slate-950"
                }`}
              >
                <span>
                  {qty} {qty === 1 ? "Supplier" : "Suppliers"}
                </span>
                {qty > 1 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? "bg-teal-500/40 text-white" : "bg-teal-50 text-teal-700"
                    }`}
                  >
                    Bundle
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-500">
          {supplierCount === 1
            ? "Need to compare 2–5 shortlisted factories? Select 2–5 above for automatic multi-supplier bundle savings."
            : `Showing bundle pricing for ${supplierCount} suppliers. You can submit all ${supplierCount} now or send remaining supplier names later by email/WhatsApp.`}
        </p>
      </div>

      {/* 4 Verification Tiers */}
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {FOUR_TIERS.map((tier) => {
          const pricing = getTieredVerificationPrice(tier.code as TieredVerificationCode, supplierCount);
          const checkoutHref = `/api/manual-review/checkout?package=${tier.code}&count=${supplierCount}`;
          const inquiryHref = inPageAnchor ? "#human-review" : `/pricing?service=${tier.code}#human-review`;

          return (
            <Card
              key={tier.code}
              className={`relative flex flex-col rounded-2xl bg-white ${
                tier.popular ? "border-2 border-teal-500 shadow-lg" : "border border-slate-200 shadow-xs"
              }`}
            >
              {tier.popular && (
                <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-teal-600 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                  <Sparkles className="h-3 w-3" />
                  Most Popular Before Deposit
                </span>
              )}
              <CardHeader className="pb-2">
                <div className="text-[11px] font-bold text-teal-700">{tier.stageTag}</div>
                <CardTitle className="mt-1 text-lg font-extrabold text-slate-950 leading-snug">{tier.name}</CardTitle>
                <p className="text-[11px] text-slate-500">{tier.delivery}</p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-3xl font-black tracking-tight text-slate-950">
                      {formatUsd(pricing.totalUsdCents)}
                    </span>
                    {supplierCount > 1 ? (
                      <>
                        <span className="text-xs font-semibold text-slate-400 line-through">
                          {formatUsd(pricing.regularUsdCents)}
                        </span>
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          Save {formatUsd(pricing.savingsUsdCents)}
                        </span>
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-500">/ supplier · PDF</span>
                    )}
                  </div>
                  {supplierCount > 1 && (
                    <div className="text-[11px] font-medium text-slate-500">
                      {supplierCount} suppliers · ~{formatUsd(pricing.unitUsdCents)} / supplier · PDF each
                    </div>
                  )}
                </div>
                <div className="mt-3 rounded-lg bg-teal-50/70 border border-teal-100 px-2.5 py-2 text-[11px] leading-snug text-teal-950">
                  <span className="font-extrabold uppercase tracking-wider text-[10px] text-teal-700 block mb-0.5">
                    Recommended stage
                  </span>
                  {tier.recommendedStage}
                </div>
                <p className="mt-2 rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-xs leading-relaxed text-slate-700">
                  {tier.idealFor}
                </p>

                <div className="mt-4 border-t border-slate-100 pt-4 flex-1">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900">What is included</h3>
                  <ul className="mt-2.5 space-y-2 text-[11.5px] leading-relaxed text-slate-700">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Direct Dynamic Stripe Payment Button */}
                <div className="mt-5 space-y-2">
                  <a
                    href={checkoutHref}
                    className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition-colors shadow-sm ${
                      tier.popular
                        ? "bg-teal-600 !text-white hover:bg-teal-700"
                        : "bg-teal-600/95 !text-white hover:bg-teal-700"
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {supplierCount === 1
                      ? `Pay ${formatUsd(pricing.totalUsdCents)} & Start Now`
                      : `Pay ${formatUsd(pricing.totalUsdCents)} (${supplierCount} Suppliers)`}
                  </a>

                  {inPageAnchor ? (
                    <a
                      href={inquiryHref}
                      onClick={() => handleSelectInPage(tier.code)}
                      className="block text-center text-[11px] font-semibold text-slate-500 hover:text-teal-700 transition-colors"
                    >
                      Or request free scope check first →
                    </a>
                  ) : (
                    <Link
                      href={inquiryHref}
                      onClick={() => handleSelectInPage(tier.code)}
                      className="block text-center text-[11px] font-semibold text-slate-500 hover:text-teal-700 transition-colors"
                    >
                      Or request free scope check first →
                    </Link>
                  )}

                  {tier.sampleHref && tier.sampleLabel && (
                    <a
                      href={tier.sampleHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1 pt-0.5 text-[11px] font-semibold text-teal-700 hover:text-teal-800 transition-colors"
                    >
                      <FileCheck2 className="h-3.5 w-3.5 text-teal-600" />
                      {tier.sampleLabel}
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 3-Supplier Deep Decision Bundle Strip */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-950 text-white p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-teal-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
              3-Supplier Bundle · Save {formatUsd(BUNDLE_SAVINGS_CENTS)}
            </span>
            <span className="text-xs font-semibold text-slate-300">
              Comparing 2–3 shortlisted factories before sampling?
            </span>
          </div>
          <div className="text-lg font-extrabold">
            {decisionBundle499.name} — {formatUsd(decisionBundle499.amountUsdCents)}{" "}
            <span className="text-xs font-normal text-slate-400">
              (Includes three full {formatUsd(decision249.amountUsdCents)} Deep Buyer Decision Reviews · 24–48h)
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={`/api/manual-review/checkout?package=${decisionBundle499.code}`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-teal-500 px-5 text-xs font-extrabold !text-slate-950 hover:bg-teal-400 transition-colors"
          >
            Pay {formatUsd(decisionBundle499.amountUsdCents)} &amp; Start Bundle <ArrowRight className="h-3.5 w-3.5" />
          </a>
          <Link
            href="/sample-report"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold !text-slate-200 hover:bg-slate-800 transition-colors"
          >
            Inspect Sample Reports
          </Link>
        </div>
      </div>

      {/* Desk Due Diligence vs On-Site QC Audit Complementarity Note */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-slate-600">
            <strong className="text-slate-900">Clear scope boundary (what we check vs. what we do not):</strong>{" "}
            All {formatUsd(basic39.amountUsdCents)}–{formatUsd(decision249.amountUsdCents)} desk reviews analyze official
            Chinese public corporate, court, credit, and footprint records <em>before</em> you pay. We do{" "}
            <strong>not</strong> perform on-site visits/satellite inspections, verify private bank accounts, supply
            original business license scans, or audit overseas lab certificates (CE/FCC/FDA/UL) — and public-record
            screening is commercial risk intelligence, not formal Chinese legal advice.
          </div>
        </div>
        <div className="flex flex-wrap shrink-0 gap-2">
          <a
            href="/samples/gocnscout-sample-identity-check-149.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <FileCheck2 className="h-4 w-4 text-slate-600" />
            $149 Sample PDF
          </a>
          <a
            href="/samples/gocnscout-sample-decision-review-249.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors"
          >
            <FileCheck2 className="h-4 w-4 text-teal-600" />
            $249 Sample PDF
          </a>
        </div>
      </div>

      <p className="mt-5 text-center text-xs text-slate-500">
        Want DIY Excel calculators &amp; bilingual PO templates first?{" "}
        <Link href="/templates" className="font-semibold text-teal-700 underline hover:text-teal-800">
          Start with our $19–$49 DIY Vetting Templates
        </Link>{" "}
        (100% auto-credited toward any $89+ human review within 14 days) · Or explore our{" "}
        <Link href="/data-license" className="font-semibold text-slate-700 underline hover:text-slate-900">
          Enterprise Data License
        </Link>{" "}
        ({formatUsd(STRIPE_CATALOG.dataLicenseAnnualUsdCents)}/yr).
      </p>
    </div>
  );
}

export function HumanVerificationComparison() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-950">
          Compare All 4 Verification Tiers Side by Side ({formatUsd(basic39.amountUsdCents)} ·{" "}
          {formatUsd(risk89.amountUsdCents)} · {formatUsd(identity149.amountUsdCents)} ·{" "}
          {formatUsd(decision249.amountUsdCents)})
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Every tier is strictly scoped with zero overlap. Choose the depth that matches your order value and payment
          stage.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-[980px] w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
              <th className="w-[16%] px-4 py-4 border-r border-slate-200">Review Area</th>
              <th className="w-[20%] px-4 py-4 border-r border-slate-200">
                Basic Identity ({formatUsd(basic39.amountUsdCents)})
              </th>
              <th className="w-[22%] px-4 py-4 bg-teal-600 text-white border-r border-teal-500">
                <div className="flex items-center justify-between gap-1.5">
                  <span>Risk Screening ({formatUsd(risk89.amountUsdCents)})</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                    Popular
                  </span>
                </div>
              </th>
              <th className="w-[21%] px-4 py-4 border-r border-slate-200">
                Footprint Audit ({formatUsd(identity149.amountUsdCents)})
              </th>
              <th className="w-[21%] px-4 py-4 bg-slate-900 text-white">
                Decision Review ({formatUsd(decision249.amountUsdCents)})
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {MANUAL_REVIEW_COMPARISON_ROWS.map((row) => (
              <tr key={row.feature} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-4 font-bold text-slate-900 bg-slate-50/40 border-r border-slate-200 align-top">
                  {row.feature}
                </td>
                <td className="px-4 py-4 leading-relaxed text-slate-600 border-r border-slate-100 align-top">
                  {renderComparisonCell(row.basic39)}
                </td>
                <td className="px-4 py-4 leading-relaxed text-slate-900 bg-teal-50/30 border-r border-teal-100 font-medium align-top">
                  {renderComparisonCell(row.risk89, true)}
                </td>
                <td className="px-4 py-4 leading-relaxed text-slate-700 border-r border-slate-100 align-top">
                  {renderComparisonCell(row.identity)}
                </td>
                <td className="px-4 py-4 leading-relaxed text-slate-900 bg-slate-50/70 font-medium align-top">
                  {renderComparisonCell(row.decision, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HumanVerificationProcess() {
  const steps = [
    ["1. Choose tier & pay via Stripe", "Click Pay on $39, $89, $149, or $249 to launch a secure Stripe Checkout session instantly."],
    ["2. Submit supplier target", "Enter the English/Chinese company name, Alibaba link, website, or PI beneficiary after checkout."],
    ["3. Silent registry audit", "Our China-based analyst pulls official corporate, court, credit, and footprint records without alerting the factory."],
    ["4. Receive English PDF report", "Get a structured PDF with exact source dates, risk verdict, and pre-deposit checklist in 12–48 hours."],
  ] as const;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid gap-4 md:grid-cols-4">
        {steps.map(([title, text]) => (
          <Card key={title} className="border border-slate-200 bg-white">
            <CardContent className="p-5">
              <h3 className="text-sm font-bold text-slate-950">{title}</h3>
              <p className="mt-2 text-xs leading-5 text-slate-600">{text}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function renderComparisonCell(text: string, highlight = false) {
  const unavailable = text.startsWith("Not included");
  if (unavailable) {
    return (
      <span className="inline-flex items-start gap-1.5 text-slate-400">
        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
        <span>{text}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-start gap-1.5 ${highlight ? "text-teal-950" : "text-slate-700"}`}>
      <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${highlight ? "text-teal-600" : "text-teal-500"}`} />
      <span>{text}</span>
    </span>
  );
}
