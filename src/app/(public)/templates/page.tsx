import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WHATSAPP_URL } from "@/config/community";
import { createMetadata } from "@/config/seo";
import { DIY_TEMPLATE_LIST, DIY_TEMPLATES } from "@/config/templates";
import { formatUsd } from "@/lib/utils";

export const metadata = createMetadata({
  title: "DIY China Supplier Vetting Templates & Landed Cost Toolkits ($19–$49)",
  description:
    "Ready-to-use Excel landed cost calculators, Chinese Business License visual anatomy guides, 20-min live video audit SOPs, and bilingual pre-deposit PO & HK Payment Authorization templates. 100% automatically credited toward human due diligence within 14 days.",
  path: "/templates",
});

const vault = DIY_TEMPLATES.ALL_IN_ONE_VAULT;
const savingsCents = (vault.compareAtUsdCents || 8700) - vault.amountUsdCents;

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { checkout } = await searchParams;

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Human Services", href: "/pricing" },
          { label: "DIY Vetting Templates" },
        ]}
      />

      <section className="container-page pt-6 space-y-16">
        {checkout === "canceled" && (
          <div className="max-w-3xl mx-auto rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Checkout was canceled — no payment was charged. You can review the toolkits below or chat with us on WhatsApp if you have any questions.
          </div>
        )}

        {/* 1. Hero */}
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-800">
            <FileSpreadsheet className="h-3.5 w-3.5 text-teal-600" /> Instant Download · Zero Macros · Bilingual EN/中文
          </span>
          <h1 className="mt-3 text-3xl md:text-5xl font-extrabold tracking-tight text-slate-950">
            China Supplier Vetting &amp; Pre-Deposit DIY Toolkits
          </h1>
          <p className="mt-4 text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Built for Amazon FBA sellers, Shopify brands, and importers who want institutional-grade Excel calculators,
            visual Chinese license &amp; chop guides, and editable bilingual PO/payment templates before wiring a 30%
            deposit.
          </p>
          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-white px-4 py-2.5 text-xs font-semibold text-teal-900 shadow-xs">
            <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
            <span>
              <strong>14-Day 100% Automatic Upgrade Credit:</strong> Every dollar you spend here generates a single-use
              Stripe code that automatically deducts from any $89 Risk Screening, $149 Footprint Audit, $249 Decision
              Review, or $499 Bundle within 14 days. No login required.
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Want to test online free before buying? Try our{" "}
            <Link href="/tools/uscc-decoder" className="font-semibold text-teal-700 hover:underline">
              Free 18-Digit USCC &amp; Scope Decoder
            </Link>{" "}
            or{" "}
            <Link href="/tools/landed-cost-calculator" className="font-semibold text-teal-700 hover:underline">
              Free Landed Cost Calculator
            </Link>
            .
          </p>
        </div>

        {/* 2. Featured All-in-One Vault ($49) */}
        <div className="max-w-6xl mx-auto rounded-3xl border-2 border-teal-500 bg-slate-950 text-white shadow-xl overflow-hidden">
          <div className="grid lg:grid-cols-[1.15fr_0.85fr] items-center">
            <div className="p-7 md:p-10 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-950">
                  <Sparkles className="h-3.5 w-3.5" /> Best Value · Save {formatUsd(savingsCents)} (44% Off)
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] font-semibold text-slate-300">
                  All 3 Kits · 9 Files (.xlsx + .docx + .pdf)
                </span>
              </div>

              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">{vault.name}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{vault.summary}</p>

              <ul className="space-y-2 text-xs text-slate-200">
                {vault.includedFiles.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex flex-wrap items-end gap-4">
                <div>
                  <div className="text-xs text-slate-400 line-through">
                    Individual total: {formatUsd(vault.compareAtUsdCents || 8700)}
                  </div>
                  <div className="text-4xl font-black tracking-tight text-white">
                    {formatUsd(vault.amountUsdCents)}{" "}
                    <span className="text-xs font-medium text-slate-400">one-time · instant ZIP</span>
                  </div>
                </div>
                <a
                  href={`/api/templates/checkout?code=${vault.code}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 text-sm font-extrabold !text-slate-950 hover:bg-teal-400 transition-colors shadow-lg"
                >
                  <Download className="h-4 w-4" /> Get All-in-One Vault ({formatUsd(vault.amountUsdCents)})
                </a>
              </div>
              <p className="text-[11px] text-teal-300">{vault.upsellNote}</p>
            </div>

            <div className="bg-slate-900/80 p-6 md:p-8 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col items-center">
              <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl">
                <img
                  src={vault.previewImage}
                  alt="GoCNScout All-in-One Sourcing & Vetting Roadmap Preview"
                  className="w-full h-auto object-cover"
                />
              </div>
              <span className="mt-3 text-[11px] text-slate-400">
                Preview: Included 1-Page Executive Sourcing Roadmap PDF
              </span>
            </div>
          </div>
        </div>

        {/* 3. Individual 3 Stage-Based Kits */}
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Or Buy By Procurement Stage</span>
            <h2 className="mt-1 text-2xl md:text-3xl font-extrabold tracking-tight text-slate-950">
              Three Focused Kits — Zero Filler, Zero Overlap
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Every workbook runs natively in Microsoft Excel and Google Sheets (no broken macros). Every contract and
              RFQ is editable Word (.docx) with idiomatic English + Chinese wording.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {DIY_TEMPLATE_LIST.map((kit) => (
              <Card key={kit.code} className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="relative aspect-[16/11] w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                  <img
                    src={kit.previewImage}
                    alt={`${kit.name} preview`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-slate-950/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {kit.stageTag}
                  </span>
                </div>

                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-extrabold text-slate-950 leading-snug">{kit.name}</CardTitle>
                  <p className="text-[11px] font-semibold text-teal-700">{kit.formats}</p>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black tracking-tight text-slate-950">
                      {formatUsd(kit.amountUsdCents)}
                    </span>
                    <span className="text-xs text-slate-500">one-time download</span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{kit.summary}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-2">
                      Files Inside ZIP
                    </div>
                    <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                      {kit.includedFiles.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-2">
                    <a
                      href={`/api/templates/checkout?code=${kit.code}`}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-bold !text-white hover:bg-slate-800 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" /> Buy {kit.shortName} ({formatUsd(kit.amountUsdCents)})
                    </a>
                    <p className="text-[11px] text-center text-slate-500">
                      100% auto-credited toward $149 / $249 human review (14 days)
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* 4. Honest Boundary: What DIY Templates Do vs. What Requires Human Registry Access */}
        <div className="max-w-5xl mx-auto rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Transparent Scope Boundary</span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
              What DIY Templates Solve vs. Where Official Chinese Registries Require Human Access
            </h2>
            <p className="mt-2 text-xs md:text-sm text-slate-600 leading-relaxed">
              We never exaggerate what a spreadsheet or PDF can do. Use these templates to run tight surface checks and
              lock commercial terms—then redeem your 100% credit whenever you need deep Chinese government registry data.
            </p>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2 text-xs">
            <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-2.5">
              <div className="font-extrabold text-teal-950 uppercase tracking-wider">
                You Can Do Yourself ($19–$49 Toolkits)
              </div>
              <ul className="space-y-2 text-slate-700">
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-teal-600 shrink-0" /><span>Normalize EXW/FOB/DDP quotes, CBM freight &amp; tariff shock margins</span></li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-teal-600 shrink-0" /><span>Decode Chinese Business Licenses (USCC, manufacturing vs. trading scope)</span></li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-teal-600 shrink-0" /><span>Run an unannounced 20-minute live video walkthrough to expose middlemen</span></li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-teal-600 shrink-0" /><span>Attach quantifiable AQL specs, Golden Sample sign-off &amp; HK Payment Auth Letter</span></li>
              </ul>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 space-y-2.5">
              <div className="font-extrabold text-rose-950 uppercase tracking-wider">
                Blocked Behind Mainland Portals (Upgrade with 100% Credit)
              </div>
              <ul className="space-y-2 text-slate-700">
                <li className="flex items-start gap-2"><X className="mt-0.5 h-3.5 w-3.5 text-rose-500 shrink-0" /><span>Active Simplified Deregistration Notices &amp; cancelled branch filings (GSXT)</span></li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-3.5 w-3.5 text-rose-500 shrink-0" /><span>Annual-report insured employee headcount (spotting 0-staff shells)</span></li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-3.5 w-3.5 text-rose-500 shrink-0" /><span>Court enforcements, dishonest debtor orders, chattel mortgages &amp; labor arbitrations</span></li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-3.5 w-3.5 text-rose-500 shrink-0" /><span>Related shell companies sharing phone/email &amp; revoked domestic ISO certificates</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-teal-600" />
              Secure Stripe Checkout · Instant ZIP Download · Commercial templates only (not legal advice)
            </span>
            <div className="flex flex-wrap gap-3">
              <Link href="/sample-report" className="font-bold text-teal-700 hover:underline">
                Inspect Redacted 14-Page Human Report →
              </Link>
              <Link href="/pricing" className="font-bold text-slate-900 hover:underline">
                Compare $149 / $249 Human Reviews →
              </Link>
            </div>
          </div>
        </div>

        {/* 5. Bottom CTA */}
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-950">Already ready to verify a specific Chinese factory?</h2>
          <p className="text-sm text-slate-600">
            Skip straight to a silent 24–48h human desk review — or message our analyst desk on WhatsApp to ask which
            option fits your order size.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href="/pricing#human-review" className="bg-teal-600 hover:bg-teal-700 text-white font-semibold">
              Order Human Verification ($149–$249) <ArrowRight className="ml-2 h-4 w-4" />
            </ButtonLink>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 text-sm font-semibold !text-white hover:bg-emerald-700 transition-colors"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
