import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { UsccDecoderClient } from "@/components/tools/uscc-decoder-client";
import { createMetadata } from "@/config/seo";
import { absoluteUrl } from "@/lib/utils";

export const metadata = createMetadata({
  title: "Free China USCC Check & Business License Scope Decoder (GB 32100-2015)",
  description:
    "Verify any Chinese supplier's 18-digit Unified Social Credit Code (统一社会信用代码) using the official Mod-31 checksum algorithm, decode registration city/province, and separate factories from trading companies.",
  path: "/tools/uscc-decoder",
});

const APP_JSONLD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "GoCNScout China USCC & Business Scope Decoder",
  url: absoluteUrl("/tools/uscc-decoder"),
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const FAQ_JSONLD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "What is a Chinese 18-digit Unified Social Credit Code (USCC)?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The Unified Social Credit Code (统一社会信用代码) is China's mandatory national corporate registration identifier under standard GB 32100-2015, displayed at the top-left of every Chinese Business License.",
      },
    },
    {
      "@type": "Question",
      name: "How does the USCC check digit catch fake or altered license numbers?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The 18th character is a mathematical Mod-31 weighted checksum computed from characters 1–17, and letters I, O, S, V, and Z are strictly prohibited. Changing even one digit breaks the checksum immediately.",
      },
    },
    {
      "@type": "Question",
      name: "How can I tell a real factory from a trading company using Business Scope?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Look for physical manufacturing verbs like 生产 (produce), 制造 (manufacture), and 加工 (process) in the Business Scope (经营范围). Entities listing only 销售 (sales), 批发 (wholesale), or 贸易 (trading) without manufacturing verbs are trading companies.",
      },
    },
  ],
};

export default function UsccDecoderPage() {
  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_JSONLD) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSONLD) }} />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Free Tools", href: "/tools" },
          { label: "China USCC & Scope Decoder" },
        ]}
      />

      <section className="container-page pt-5 space-y-14 max-w-6xl mx-auto">
        {/* 1. Clean Hero + Instant Interactive Tool Above the Fold */}
        <div className="space-y-6">
          <div className="max-w-3xl">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-teal-700">
              Free Verification Tool · Standard GB 32100-2015
            </span>
            <h1 className="mt-1.5 text-3xl md:text-4xl font-extrabold tracking-tight text-slate-950">
              China USCC &amp; Business License Scope Decoder
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Validate any supplier’s 18-digit Unified Social Credit Code (统一社会信用代码) checksum, pinpoint its
              Chinese registration city/province, and detect manufacturing vs. trading keywords in seconds.
            </p>
          </div>

          <UsccDecoderClient />
        </div>

        {/* 2. Below-the-Fold Educational Reference (SEO + Buyer Education) */}
        <div className="border-t border-slate-200 pt-12 space-y-10">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">
              How China’s 18-Digit USCC (GB 32100-2015) Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Every legitimate mainland Chinese company receives an 18-character Unified Social Credit Code issued by the
              State Administration for Market Regulation (SAMR). Understanding its four segments helps overseas buyers
              spot mismatched addresses, sole-proprietor workshops, and altered license PDFs immediately.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-4 text-xs">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5">
              <div className="font-mono text-sm font-black text-teal-700">Digits 1–2</div>
              <div className="font-bold text-slate-950">Registration Authority &amp; Type</div>
              <p className="text-slate-600 leading-relaxed">
                <strong>91</strong> = Enterprise / LLC. <strong>92</strong> = Individual Sole Proprietor (个体工商户 — tiny
                shop, unlimited liability).
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5">
              <div className="font-mono text-sm font-black text-teal-700">Digits 3–8</div>
              <div className="font-bold text-slate-950">GB/T 2260 Region Code</div>
              <p className="text-slate-600 leading-relaxed">
                Identifies the province (digits 3–4, e.g. 44 = Guangdong) and city/district (e.g. 4403 = Shenzhen,
                330782 = Yiwu).
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5">
              <div className="font-mono text-sm font-black text-teal-700">Digits 9–17</div>
              <div className="font-bold text-slate-950">9-Digit Organization Code</div>
              <p className="text-slate-600 leading-relaxed">
                Legacy unique entity identifier assigned to that legal body at formation.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5">
              <div className="font-mono text-sm font-black text-teal-700">Digit 18</div>
              <div className="font-bold text-slate-950">Mod-31 Checksum Character</div>
              <p className="text-slate-600 leading-relaxed">
                Weighted modulo-31 check digit across digits 1–17. Forbidden letters: <code>I, O, S, V, Z</code>.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-slate-950">
              Chinese Business Scope (经营范围) Cheat Sheet for Importers
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="px-4 py-3 font-bold">Chinese Characters</th>
                    <th className="px-4 py-3 font-bold">Meaning</th>
                    <th className="px-4 py-3 font-bold">What It Signals for Buyers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-3 font-bold">生产 / 制造 / 加工 / 组装</td>
                    <td className="px-4 py-3">Produce / Manufacture / Process / Assemble</td>
                    <td className="px-4 py-3">Legally permitted for physical factory production (confirm active floor via live video).</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold">货物进出口 / 技术进出口</td>
                    <td className="px-4 py-3">Import &amp; Export of Goods</td>
                    <td className="px-4 py-3">Can clear China Customs directly; if missing, must export via a trading agent.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold">委托加工 / 委外生产</td>
                    <td className="px-4 py-3">Entrusted / Outsourced OEM Processing</td>
                    <td className="px-4 py-3">Subcontracts production to external factories rather than operating in-house lines.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-bold">销售 / 批发 / 贸易 / 电子商务</td>
                    <td className="px-4 py-3">Sales / Wholesale / Trading / E-commerce</td>
                    <td className="px-4 py-3">If no manufacturing verbs are present, the entity is a trading company or wholesaler.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
