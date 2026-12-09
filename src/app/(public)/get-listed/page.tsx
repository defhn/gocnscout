import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Clock,
  Globe,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { FreeQueueForm } from "@/components/listings/free-queue-form";
import { FaqSection } from "@/components/marketing/faq-section";
import { Card, CardContent } from "@/components/ui/card";
import { createMetadata } from "@/config/seo";
import { SUPPLIER_LISTING_PLANS } from "@/config/supplier-listing";
import { formatUsd } from "@/lib/utils";
import { listIndustryPagesCached } from "@/server/suppliers";

export const revalidate = 604800;

export const metadata = createMetadata({
  title: "Get Listed — Verified China Manufacturer Directory Indexing",
  description:
    "Apply for GoCNScout verified manufacturer directory indexing. Pass 18-digit USCC and domain verification within 48 hours for a crawlable official website link and English profile.",
  path: "/get-listed",
});

const LISTING_FAQS = [
  {
    question: "Does paying for verification buy higher search rankings or positive audit scores?",
    answer:
      "No. GoCNScout never sells rankings, sponsored top-3 badges, or favorable due diligence verdicts. The fee strictly covers manual 18-digit USCC registry verification, official domain consistency review, and annual English directory hosting. Entities that fail registry checks are rejected and refunded in full.",
  },
  {
    question: "Are we required to publish personal contact details or mobile numbers?",
    answer:
      "No — personal or direct contact fields are 100% optional. After payment, you can leave all contact fields blank and link solely to your official website. If you choose to publish a business sales email or WhatsApp, a separate opt-in public display consent is recorded, and you can withdraw and erase it anytime via your private management link.",
  },
  {
    question: "Is our official website link clickable and crawlable by search engines?",
    answer:
      "Yes. Both Verified Standard Listing ($39 early bird / $69 regular) and Verified Manufacturer Profile ($99 early bird / $149 regular) include a clickable, crawlable official website link (no nofollow) and a Google-indexable manufacturer page at /manufacturers/[slug].",
  },
  {
    question: "What if our company is already in the GoCNScout database?",
    answer:
      "During manual review, our editors automatically check for any existing record matching your Chinese/English name or domain and merge your verified profile into that entry rather than creating a duplicate.",
  },
  {
    question: "Do you charge automatic recurring renewals?",
    answer:
      "No. Both paid plans are single 1-year payments (no surprise auto-renewal charges). We send a reminder email 30 days before your 12-month verification period ends.",
  },
];

export default async function GetListedPage() {
  const industryPages = await listIndustryPagesCached().catch(() => []);
  const industryOptions = industryPages.map((item) => item.industryName).filter(Boolean);
  const freePlan = SUPPLIER_LISTING_PLANS.FREE_QUEUE;
  const standardPlan = SUPPLIER_LISTING_PLANS.VERIFIED_STANDARD;
  const profilePlan = SUPPLIER_LISTING_PLANS.VERIFIED_PROFILE;

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Get Listed (For Suppliers)" }]} />

      {/* Hero */}
      <section className="container-page pt-8 pb-12">
        <div className="max-w-4xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
            Verified Manufacturer Directory · 独立核验厂商名录
          </span>
          <h1 className="mt-4 text-4xl md:text-5xl font-extrabold tracking-tight text-slate-950 leading-tight">
            List Your Verified China Factory Profile for Global Buyers
          </h1>
          <p className="mt-4 text-base md:text-lg text-slate-600 leading-relaxed max-w-3xl">
            Pass 48-hour <strong>18-digit USCC &amp; official domain verification</strong> to publish an indexable
            English manufacturer profile with a crawlable official website link across our City and Industry sourcing
            directories. Zero ad auctions. Zero forced personal data disclosure.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <BadgeCheck className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-slate-900">Editorial Verification Only</div>
                <div className="text-slate-500 mt-0.5">We never sell rankings or paid endorsements. Failed checks are refunded.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <Globe className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-slate-900">Crawlable Official Website Link</div>
                <div className="text-slate-500 mt-0.5">Both paid tiers include a clickable official website link &amp; indexable SEO page.</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <Lock className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-slate-900">100% Optional Contact Fields</div>
                <div className="text-slate-500 mt-0.5">Leave contact fields blank or opt in with one-click withdrawal anytime.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="container-page pb-16">
        <div className="grid gap-6 lg:grid-cols-3 items-stretch">
          {/* Free Queue */}
          <Card className="border-slate-200 bg-white flex flex-col">
            <CardContent className="p-6 md:p-7 flex flex-col flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                  {freePlan.badge}
                </span>
                <span className="text-xs font-medium text-slate-500">{freePlan.nameZh}</span>
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-950">{freePlan.name}</h2>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-black text-slate-950">$0</span>
                <span className="text-xs text-slate-500">unscheduled queue</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">{freePlan.summary}</p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 flex-1">
                {freePlan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <a
                  href="#free-queue"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  Submit to Free Queue Below
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Verified Standard */}
          <Card className="border-teal-300 bg-white shadow-sm flex flex-col">
            <CardContent className="p-6 md:p-7 flex flex-col flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-1 text-[11px] font-bold text-teal-800">
                  {standardPlan.badge}
                </span>
                <span className="text-xs font-medium text-teal-700">{standardPlan.nameZh}</span>
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-950">{standardPlan.name}</h2>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-black text-slate-950">{formatUsd(standardPlan.amountUsdCents)}</span>
                <span className="text-sm font-semibold text-slate-400 line-through">
                  {formatUsd(standardPlan.regularAmountUsdCents)}
                </span>
                <span className="text-xs text-slate-500">/ year (one-time)</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">{standardPlan.summary}</p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 flex-1">
                {standardPlan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href="/api/listings/checkout?tier=VERIFIED_STANDARD"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold !text-white hover:bg-slate-800 transition-colors"
                >
                  Get Verified Standard ({formatUsd(standardPlan.amountUsdCents)})
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Verified Profile */}
          <Card className="border-2 border-teal-600 bg-white shadow-md relative flex flex-col">
            <CardContent className="p-6 md:p-7 flex flex-col flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white">
                  <Sparkles className="h-3 w-3" />
                  {profilePlan.badge}
                </span>
                <span className="text-xs font-medium text-teal-700">{profilePlan.nameZh}</span>
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-950">{profilePlan.name}</h2>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-black text-teal-700">{formatUsd(profilePlan.amountUsdCents)}</span>
                <span className="text-sm font-semibold text-slate-400 line-through">
                  {formatUsd(profilePlan.regularAmountUsdCents)}
                </span>
                <span className="text-xs text-slate-500">/ year (one-time)</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">{profilePlan.summary}</p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 flex-1">
                {profilePlan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href="/api/listings/checkout?tier=VERIFIED_PROFILE"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold !text-white hover:bg-teal-700 transition-colors"
                >
                  Get Verified Profile ({formatUsd(profilePlan.amountUsdCents)})
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-xl font-extrabold text-slate-950">How Verification &amp; Publishing Works (入驻核验流程)</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-4 text-xs">
            <div>
              <div className="text-teal-700 font-black text-sm">01 · Pay Verification Fee</div>
              <p className="mt-1.5 text-slate-600 leading-relaxed">
                Complete secure 1-year Stripe checkout. No buyer account signup required — your billing email stays strictly private.
              </p>
            </div>
            <div>
              <div className="text-teal-700 font-black text-sm">02 · Submit Company Profile</div>
              <p className="mt-1.5 text-slate-600 leading-relaxed">
                Enter your 18-digit USCC (instant GB 32100-2015 validation), official website, products, photos, and optionally upload a license scan.
              </p>
            </div>
            <div>
              <div className="text-teal-700 font-black text-sm">03 · Choose Contact Visibility</div>
              <p className="mt-1.5 text-slate-600 leading-relaxed">
                Decide freely whether to display a business sales email or WhatsApp. Leave blank if you only want buyers routed to your website.
              </p>
            </div>
            <div>
              <div className="text-teal-700 font-black text-sm">04 · 48h Review &amp; Go Live</div>
              <p className="mt-1.5 text-slate-600 leading-relaxed">
                Our team checks official Chinese registry status and deduplicates existing records, then publishes your indexable page and sends your private management link.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Free Editorial Queue Form */}
      <section id="free-queue" className="container-page pb-16">
        <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Building2 className="h-4 w-4 text-teal-600" />
            Free Editorial Queue · 免费候选池登记
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-950">Submit Basic Corporate Identifiers ($0)</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            For manufacturers who do not need a clickable official website link or 48-hour verification. Entries are
            reviewed periodically every 60–90 days and published as text-only baseline records when eligible.
          </p>
          <div className="mt-6">
            <FreeQueueForm industryOptions={industryOptions} />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page">
        <FaqSection title="Verified Directory Listing FAQ" items={LISTING_FAQS} />
      </section>
    </div>
  );
}
