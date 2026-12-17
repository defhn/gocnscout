import { CheckCircle2, Clock, MessageCircle, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { WHATSAPP_URL } from "@/config/community";
import { getQuickCheckPackage, normalizeSupplierQuantity } from "@/config/manual-review";
import { createMetadata } from "@/config/seo";
import { formatUsd } from "@/lib/utils";
import { stripe } from "@/server/stripe";

export const metadata = createMetadata({
  title: "Submit Your Target Supplier — Paid Verification Order",
  description: "Confirm target Chinese supplier details for your paid GoCNScout verification PDF report.",
  path: "/manual-review/order",
  noindex: true,
});

export default async function QuickCheckOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; submitted?: string }>;
}) {
  const { session_id: sessionId, submitted } = await searchParams;

  let pkg = null;
  let customerEmail = "";
  let customerName = "";
  let paidAmountCents = 0;
  let supplierHint = "";
  let supplierCount = 1;
  let verified = false;

  if (sessionId && sessionId.startsWith("cs_")) {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      if (session.payment_status === "paid" && session.metadata?.kind === "QUICK_CHECK") {
        pkg = getQuickCheckPackage(session.metadata?.quickPackageCode || "");
        customerEmail = session.customer_details?.email || "";
        customerName = session.customer_details?.name || "";
        paidAmountCents = session.amount_total ?? pkg?.amountUsdCents ?? 0;
        supplierHint = session.metadata?.supplierHint || "";
        supplierCount = normalizeSupplierQuantity(session.metadata?.supplierCount);
        verified = Boolean(pkg);
      }
    } catch {
      verified = false;
    }
  }

  if (!verified || !pkg || !sessionId) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="container-page max-w-xl mx-auto text-center space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-2xl font-extrabold text-slate-950">Payment Session Not Verified</h1>
          <p className="text-sm text-slate-600">
            We could not verify a completed payment for this link. If you already paid, please email{" "}
            <strong>gerry@gocnscout.com</strong> or message us on WhatsApp with your Stripe receipt.
          </p>
          <ButtonLink href="/pricing">Back to Pricing</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Pricing", href: "/pricing" },
          { label: "Paid Order Intake" },
        ]}
      />

      <section className="container-page pt-6 max-w-2xl mx-auto space-y-6">
        <div className="rounded-3xl border border-teal-200 bg-white p-7 md:p-9 shadow-md space-y-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-teal-600">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Payment Confirmed · {formatUsd(paidAmountCents)}
              </div>
              <h1 className="text-2xl font-extrabold text-slate-950">
                {pkg.name}
                {supplierCount > 1 ? ` (${supplierCount} Suppliers)` : ""}
              </h1>
              <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-teal-600" />
                {pkg.delivery} · {pkg.pdfPages} · 100% confidential (we never contact the supplier)
              </p>
            </div>
          </div>

          {submitted === "1" ? (
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 space-y-3">
              <div className="text-base font-extrabold text-teal-950">Target Supplier Received — Audit In Progress</div>
              <p className="text-xs text-teal-900 leading-relaxed">
                Our analyst desk has received your paid order details and is now pulling official Chinese public
                registry records. We will deliver your English PDF report directly to your email within{" "}
                <strong>{pkg.delivery.replace("Delivered within ", "")}</strong>.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold !text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" /> Send Extra Docs / License Photo on WhatsApp
                </a>
                <ButtonLink href="/pricing" variant="outline">
                  Back to Pricing
                </ButtonLink>
              </div>
            </div>
          ) : (
            <form action="/api/manual-review/order/submit" method="post" className="grid gap-4">
              <input type="hidden" name="sessionId" value={sessionId} />
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                <strong>Final step:</strong> Enter the Chinese supplier names (English or Chinese), Alibaba storefront
                links, or websites below so our analyst can start your{" "}
                <strong>
                  {pkg.name}
                  {supplierCount > 1 ? ` (${supplierCount} Suppliers)` : ""}
                </strong>{" "}
                immediately. <strong>All supplier fields below are optional</strong> — fill in what you have now, or
                leave blank and email/WhatsApp us the rest anytime.
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                  Your Name *
                  <Input name="name" defaultValue={customerName} placeholder="e.g. Alex Mercer" required />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                  Report Delivery Email *
                  <Input name="email" type="email" defaultValue={customerEmail} placeholder="you@company.com" required />
                </label>
              </div>

              <div className="grid gap-3">
                {Array.from({ length: supplierCount }, (_, idx) => {
                  const slot = idx + 1;
                  const fieldName = slot === 1 ? "supplierTarget" : `supplierTarget${slot}`;
                  return (
                    <label key={fieldName} className="grid gap-1.5 text-xs font-semibold text-slate-700">
                      {supplierCount > 1
                        ? `Supplier #${slot} — Name / Alibaba Storefront / Website (Optional)`
                        : "Chinese Supplier Name / Alibaba Storefront / Website URL (Optional)"}
                      <Input
                        name={fieldName}
                        defaultValue={slot === 1 ? supplierHint : ""}
                        placeholder="Optional: paste company name (English/Chinese), 18-digit USCC, or Alibaba URL"
                      />
                    </label>
                  );
                })}
              </div>

              <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                Specific Questions or Payment Account Name (Optional)
                <Textarea
                  name="notes"
                  rows={4}
                  placeholder="Optional: paste the bank beneficiary name on the PI, claimed factory city, target product, or any specific concern you want highlighted in your PDF report..."
                />
              </label>

              <Button type="submit" className="h-11 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm cursor-pointer">
                Start My {pkg.name} Now
              </Button>

              <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                Have a Business License scan or PI PDF? You can also forward it to gerry@gocnscout.com or WhatsApp.
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
