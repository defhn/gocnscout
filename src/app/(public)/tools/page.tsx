import { ArrowRight, Calculator, CheckCircle2, FileSearch, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createMetadata } from "@/config/seo";

export const metadata = createMetadata({
  title: "Free China Supplier Vetting Tools (USCC Decoder & Landed Cost Calculator)",
  description:
    "Free deterministic tools for overseas importers: verify Chinese 18-digit Unified Social Credit Codes (GB 32100-2015), decode Chinese Business License scopes, and calculate true EXW/FOB/DDP landed costs.",
  path: "/tools",
});

export default function ToolsHubPage() {
  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Free Tools" }]} />

      <section className="container-page pt-6 space-y-12">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600" /> 100% Free · No Sign-Up Required
          </span>
          <h1 className="mt-3 text-3xl md:text-5xl font-extrabold tracking-tight text-slate-950">
            Free China Supplier Vetting &amp; Landed Cost Tools
          </h1>
          <p className="mt-4 text-sm md:text-base text-slate-600 leading-relaxed">
            Built with deterministic statutory formulas — zero AI guessing. Verify any supplier’s 18-digit registration
            code, decode Chinese Business Scope verbs, and compare EXW/FOB/DDP landed margins in seconds.
          </p>
        </div>

        <div className="max-w-5xl mx-auto grid gap-6 md:grid-cols-2">
          <Card className="rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col">
            <CardHeader>
              <span className="w-fit rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800">
                GB 32100-2015 + GB/T 2260
              </span>
              <CardTitle className="mt-2 text-xl font-extrabold text-slate-950 flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-teal-600" />
                China USCC &amp; Business Scope Decoder
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  Verify the Mod-31 mathematical check digit on any 18-digit Chinese Unified Social Credit Code (USCC),
                  resolve its exact Chinese province/city of registration, and classify Business Scope verbs.
                </p>
                <ul className="space-y-1.5 text-slate-700">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Catches typos, fake digits, and forbidden I/O/S/V/Z characters</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Flags Sole Proprietors (92) vs. Limited Companies (91)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Separates 生产/制造 (Factory) vs. 销售/贸易 (Trader)</li>
                </ul>
              </div>
              <Link
                href="/tools/uscc-decoder"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-xs font-extrabold !text-white hover:bg-teal-700 transition-colors"
              >
                Open USCC &amp; Scope Decoder <ArrowRight className="h-4 w-4" />
              </Link>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col">
            <CardHeader>
              <span className="w-fit rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                EXW / FOB / CIF / DDP
              </span>
              <CardTitle className="mt-2 text-xl font-extrabold text-slate-950 flex items-center gap-2">
                <Calculator className="h-5 w-5 text-teal-600" />
                China Landed Cost &amp; Low-Price Trap Calculator
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  Compare up to 3 factory quotes apples-to-apples across different Incoterms, calculate true landed
                  unit cost &amp; upfront deposit cash, and spot abnormally low quotes (&gt;20% below average).
                </p>
                <ul className="space-y-1.5 text-slate-700">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Normalizes EXW trucking, ocean freight, duties &amp; QC fees</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Instant net margin after Amazon FBA / Shopify fees</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Automatic &gt;20% below-average distress quote red flag</li>
                </ul>
              </div>
              <Link
                href="/tools/landed-cost-calculator"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-extrabold !text-white hover:bg-slate-800 transition-colors"
              >
                Open Landed Cost Calculator <ArrowRight className="h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
