import { ArrowRight, CheckCircle2, Clock, Download, ShieldCheck, Ticket } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { createMetadata } from "@/config/seo";
import { buildTemplateCreditCode, getDiyTemplate, TEMPLATE_CREDIT_WINDOW_DAYS } from "@/config/templates";
import { formatUsd } from "@/lib/utils";
import { stripe } from "@/server/stripe";
import { ensureTemplateUpgradePromoCode, type TemplateCreditGrant } from "@/server/templates/credit";

export const metadata = createMetadata({
  title: "Download Your GoCNScout DIY Sourcing Toolkit",
  description: "Verified instant download and 14-day 100% automatic Stripe upgrade credit code.",
  path: "/templates/success",
  noindex: true,
});

export default async function TemplateSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;

  let product = null;
  let customerEmail = "";
  let verified = false;
  let creditGrant: TemplateCreditGrant | null = null;
  let paidCents = 0;

  if (sessionId && sessionId.startsWith("cs_")) {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      if (session.payment_status === "paid" && session.metadata?.kind === "DIY_TEMPLATE") {
        product = getDiyTemplate(session.metadata?.templateCode || "");
        customerEmail = session.customer_details?.email || "";
        verified = Boolean(product);

        if (product) {
          paidCents = session.amount_total || product.amountUsdCents;
          creditGrant = await ensureTemplateUpgradePromoCode({
            sessionId,
            templateCode: product.code,
            amountUsdCents: paidCents,
            createdUnix: session.created || Math.floor(new Date().getTime() / 1000),
          });
        }
      }
    } catch {
      verified = false;
    }
  }

  if (!verified || !product || !sessionId) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="container-page max-w-xl mx-auto text-center space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-2xl font-extrabold text-slate-950">Checkout Session Not Verified</h1>
          <p className="text-sm text-slate-600">
            We could not verify a completed payment for this link. If you already paid, please email{" "}
            <strong>gerry@gocnscout.com</strong> with your Stripe receipt and we will send your files immediately.
          </p>
          <ButtonLink href="/templates">Back to DIY Templates</ButtonLink>
        </div>
      </div>
    );
  }

  const creditCode = creditGrant?.code || buildTemplateCreditCode(sessionId);
  const creditAmountCents = paidCents || product.amountUsdCents;
  const risk89NetCents = Math.max(0, 8900 - creditAmountCents);
  const identityNetCents = Math.max(0, 14900 - creditAmountCents);
  const decisionNetCents = Math.max(0, 24900 - creditAmountCents);
  const expiresLabel = creditGrant?.expiresAtUnix
    ? new Date(creditGrant.expiresAtUnix * 1000).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : `${TEMPLATE_CREDIT_WINDOW_DAYS} days from purchase`;

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "DIY Templates", href: "/templates" },
          { label: "Download Ready" },
        ]}
      />

      <section className="container-page pt-6 max-w-3xl mx-auto space-y-6">
        <div className="rounded-3xl border border-teal-200 bg-white p-7 md:p-9 shadow-md space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-teal-600">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">Payment Verified · No Account Needed</div>
              <h1 className="text-2xl font-extrabold text-slate-950">{product.name}</h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Thank you{customerEmail ? ` (${customerEmail})` : ""}! Click below to download your complete ZIP package
            immediately. Bookmark this page if you want to re-download later or redeem your 14-day upgrade credit.
          </p>

          <a
            href={`/api/templates/download?session_id=${encodeURIComponent(sessionId)}`}
            className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-teal-600 px-7 text-sm font-extrabold !text-white hover:bg-teal-700 transition-colors shadow-sm"
          >
            <Download className="h-4 w-4" /> Download {product.zipFileName}
          </a>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-900">Files Included</div>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {product.includedFiles.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
          </div>

          {/* 14-Day 100% Automatic Stripe Upgrade Credit Card */}
          <div className="rounded-2xl border-2 border-slate-900 bg-slate-950 text-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-400">
                <Ticket className="h-4 w-4" /> Your {TEMPLATE_CREDIT_WINDOW_DAYS}-Day 100% Automatic Stripe Credit
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-teal-300">
                <Clock className="h-3 w-3" /> Valid until {expiresLabel}
              </span>
            </div>

            <div>
              <div className="text-2xl font-black tracking-wider text-white font-mono">{creditCode}</div>
              <p className="mt-1 text-xs text-slate-300">
                Automatically deducts <strong>{formatUsd(creditAmountCents)}</strong> at Stripe Checkout on any $89
                Risk Screening, $149 Footprint Audit, $249 Buyer Decision Review, or $499 Bundle (single-use, valid for{" "}
                {TEMPLATE_CREDIT_WINDOW_DAYS} days).
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3 pt-1">
              <a
                href={`/api/manual-review/checkout?package=RISK_SCREENING_89&creditCode=${encodeURIComponent(creditCode)}`}
                className="inline-flex h-11 items-center justify-center gap-1 rounded-xl bg-teal-500 px-3 text-xs font-extrabold !text-slate-950 hover:bg-teal-400 transition-colors"
              >
                $89 Risk Check ({formatUsd(risk89NetCents)}) <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={`/api/manual-review/checkout?package=IDENTITY_SINGLE&creditCode=${encodeURIComponent(creditCode)}`}
                className="inline-flex h-11 items-center justify-center gap-1 rounded-xl border border-teal-400/50 bg-slate-900 px-3 text-xs font-extrabold !text-white hover:bg-slate-800 transition-colors"
              >
                $149 Audit ({formatUsd(identityNetCents)}) <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={`/api/manual-review/checkout?package=DECISION_SINGLE&creditCode=${encodeURIComponent(creditCode)}`}
                className="inline-flex h-11 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-extrabold !text-white hover:bg-slate-800 transition-colors"
              >
                $249 Decision ({formatUsd(decisionNetCents)}) <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-400 shrink-0" />
              Returning later? Copy <strong>{creditCode}</strong> and paste it into the Stripe promotion code box when
              ordering from <strong>gocnscout.com/pricing</strong> — {formatUsd(creditAmountCents)} comes off instantly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
