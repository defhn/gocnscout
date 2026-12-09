import { Breadcrumbs } from "@/components/layout/breadcrumb";
import { ManageListingClient } from "@/components/listings/manage-listing-client";
import { ButtonLink } from "@/components/ui/button";
import { createMetadata } from "@/config/seo";
import { findListingOrderByAccess } from "@/server/listings/repository";

export const metadata = createMetadata({
  title: "Manage Verified Manufacturer Listing & Contact Consent",
  description: "Check listing verification status or withdraw optional public business contact consent anytime.",
  path: "/get-listed/manage",
  noindex: true,
});

export default async function ManageListingPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; session_id?: string }>;
}) {
  const { token, session_id: sessionId } = await searchParams;
  const order = token || sessionId ? await findListingOrderByAccess({ manageToken: token, sessionId }) : null;
  const accessKey = token || sessionId || "";

  if (!order || !accessKey) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="container-page max-w-xl mx-auto text-center space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
          <h1 className="text-2xl font-extrabold text-slate-950">Invalid Management Link</h1>
          <p className="text-sm text-slate-600">
            Please open the private management link sent to your confirmation email, or contact{" "}
            <strong>gerry@gocnscout.com</strong> for immediate contact removal or profile updates.
          </p>
          <ButtonLink href="/get-listed">Back to Get Listed</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Get Listed", href: "/get-listed" },
          { label: "Manage Listing" },
        ]}
      />
      <section className="container-page pt-6 max-w-3xl mx-auto">
        <ManageListingClient
          token={accessKey}
          isSessionAccess={!token && Boolean(sessionId)}
          initial={{
            id: order.id,
            tier: order.tier,
            status: order.status,
            companyNameEn: order.companyNameEn,
            companyNameCn: order.companyNameCn,
            liveSlug: order.supplier?.slug || null,
            expiresAt: order.expiresAt ? order.expiresAt.toISOString() : null,
            publicContactLabel: order.publicContactLabel,
            publicContactRole: order.publicContactRole,
            publicSalesEmail: order.publicSalesEmail,
            publicPhone: order.publicPhone,
            publicWhatsapp: order.publicWhatsapp,
            contactDisplayConsent: order.contactDisplayConsent,
          }}
        />
      </section>
    </div>
  );
}
