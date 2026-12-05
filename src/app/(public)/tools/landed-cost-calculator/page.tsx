import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { LandedCostClient } from "@/components/tools/landed-cost-client";
import { createMetadata } from "@/config/seo";
import { absoluteUrl } from "@/lib/utils";

export const metadata = createMetadata({
  title: "Free China Landed Cost & Supplier Quote Calculator (EXW vs FOB vs DDP)",
  description:
    "Compare Chinese factory quotes apples-to-apples across EXW, FOB, CIF, and DDP, calculate true landed unit cost and FBA margins, and detect >20% abnormally low-price traps.",
  path: "/tools/landed-cost-calculator",
});

const APP_JSONLD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "GoCNScout China Landed Cost & Quote Trap Calculator",
  url: absoluteUrl("/tools/landed-cost-calculator"),
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function LandedCostCalculatorPage() {
  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_JSONLD) }} />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Free Tools", href: "/tools" },
          { label: "Landed Cost Calculator" },
        ]}
      />

      <section className="container-page pt-5 space-y-14 max-w-6xl mx-auto">
        <div className="space-y-6">
          <div className="max-w-3xl">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-teal-700">
              Free Procurement Tool · EXW / FOB / CIF / DDP
            </span>
            <h1 className="mt-1.5 text-3xl md:text-4xl font-extrabold tracking-tight text-slate-950">
              China Landed Cost &amp; Quote Comparison Calculator
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Never compare an EXW Yiwu quote directly against an FOB Ningbo or DDP US quote. Enter your supplier
              numbers below to see true landed unit cost, upfront cash needed, and automatic low-price anomaly flags.
            </p>
          </div>

          <LandedCostClient />
        </div>

        {/* Below-the-Fold SEO Content */}
        <div className="border-t border-slate-200 pt-12 grid gap-8 md:grid-cols-3 text-xs leading-relaxed text-slate-600">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
            <h2 className="text-base font-extrabold text-slate-950">EXW vs. FOB vs. DDP Explained</h2>
            <p>
              <strong>EXW (Ex Works)</strong> excludes China domestic trucking and export customs clearance — adding
              $250–$600 per shipment. <strong>FOB</strong> includes China export clearance and delivery onto the vessel.{" "}
              <strong>DDP</strong> bundles freight and import duties into the seller&apos;s quote.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
            <h2 className="text-base font-extrabold text-slate-950">Why &gt;20% Cheaper Quotes Are Dangerous</h2>
            <p>
              Raw material and labor costs inside a Chinese manufacturing hub rarely vary by more than 10–15% at equal
              spec. Quotes 20%+ below peer averages often signal hidden grade downgrades or cash-strapped factories
              facing court debt.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
            <h2 className="text-base font-extrabold text-slate-950">True Landed Cost Formula</h2>
            <p>
              <code>(Qty × Unit Price + China Local + Ocean/Air Freight + Goods × Tariff% + Customs/QC + Tooling) ÷ Qty</code>
              . Include pre-shipment AQL inspection (~$290) before finalizing retail margins.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
