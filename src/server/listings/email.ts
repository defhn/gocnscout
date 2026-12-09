import { env } from "@/lib/env";
import { absoluteUrl, formatUsd } from "@/lib/utils";
import { sendTransactionalEmail } from "@/server/email";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendListingPaidOnboardingEmail(input: {
  to: string;
  planName: string;
  amountUsdCents: number;
  sessionId: string;
  rawManageToken?: string | null;
}) {
  if (!env.BREVO_API_KEY) return;
  const onboardingUrl = absoluteUrl(
    input.rawManageToken
      ? `/get-listed/onboarding?token=${encodeURIComponent(input.rawManageToken)}`
      : `/get-listed/onboarding?session_id=${encodeURIComponent(input.sessionId)}`,
  );
  const manageUrl = input.rawManageToken
    ? absoluteUrl(`/get-listed/manage?token=${encodeURIComponent(input.rawManageToken)}`)
    : null;

  await sendTransactionalEmail({
    to: input.to,
    subject: `[GoCNScout] Payment Confirmed — Complete Your ${input.planName} Profile`,
    html: [
      `<h2>Thank you for your ${escapeHtml(input.planName)} order (${escapeHtml(formatUsd(input.amountUsdCents))})</h2>`,
      `<p>Your payment has been confirmed. Next, please submit your company registration details (18-digit USCC, official website, products, and optional public business contact) so our editorial desk can complete verification within 48 hours.</p>`,
      `<p><a href="${escapeHtml(onboardingUrl)}" style="display:inline-block;padding:10px 18px;background:#0d9488;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Complete Company Profile Form</a></p>`,
      manageUrl
        ? `<p style="font-size:13px;color:#475569;">Save this private management link to check review status or withdraw/edit optional public contact info at any time: <a href="${escapeHtml(manageUrl)}">${escapeHtml(manageUrl)}</a></p>`
        : "",
      `<p style="font-size:12px;color:#64748b;">Note: Your billing email is never published publicly. Contact details on your profile are 100% optional and require separate opt-in consent.</p>`,
    ].join(""),
  }).catch((err) => {
    console.error("[listings] Failed to send paid onboarding email:", err);
  });
}

export async function sendListingSubmittedAdminEmail(input: {
  orderId: string;
  tier: string;
  companyNameEn: string;
  companyNameCn: string;
  uscc: string;
  websiteUrl: string;
  contactConsent: boolean;
}) {
  if (!env.BREVO_API_KEY || !env.SUPPORT_EMAIL) return;
  const adminUrl = absoluteUrl("/admin/listings");

  await sendTransactionalEmail({
    to: env.SUPPORT_EMAIL,
    subject: `[GoCNScout Listing Review] ${input.tier} — ${input.companyNameEn}`,
    html: [
      `<h2>New Supplier Listing Submission Ready for Review</h2>`,
      `<p><strong>Tier:</strong> ${escapeHtml(input.tier)}</p>`,
      `<p><strong>Company (EN):</strong> ${escapeHtml(input.companyNameEn)}</p>`,
      `<p><strong>Company (CN):</strong> ${escapeHtml(input.companyNameCn)}</p>`,
      `<p><strong>USCC:</strong> ${escapeHtml(input.uscc)}</p>`,
      `<p><strong>Website:</strong> ${escapeHtml(input.websiteUrl)}</p>`,
      `<p><strong>Opt-in Public Contact Consent:</strong> ${input.contactConsent ? "YES" : "NO (website only)"}</p>`,
      `<p><a href="${escapeHtml(adminUrl)}">Open Admin Review Queue (${escapeHtml(input.orderId)})</a></p>`,
    ].join(""),
  }).catch((err) => {
    console.error("[listings] Failed to send admin review email:", err);
  });
}

export async function sendListingApprovedEmail(input: {
  to: string;
  companyNameEn: string;
  slug: string;
}) {
  if (!env.BREVO_API_KEY) return;
  const liveUrl = absoluteUrl(`/manufacturers/${input.slug}`);

  await sendTransactionalEmail({
    to: input.to,
    subject: `[GoCNScout] Approved & Live: ${input.companyNameEn}`,
    html: [
      `<h2>Your Verified Manufacturer Profile Is Now Live</h2>`,
      `<p>Our verification desk has reviewed and published <strong>${escapeHtml(input.companyNameEn)}</strong> on GoCNScout.</p>`,
      `<p><a href="${escapeHtml(liveUrl)}" style="display:inline-block;padding:10px 18px;background:#0d9488;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">View Live Manufacturer Page</a></p>`,
      `<p style="font-size:12px;color:#64748b;">Need to update details or withdraw optional public contact consent? Use the private management link from your confirmation email or reply to ${escapeHtml(env.SUPPORT_EMAIL)}.</p>`,
    ].join(""),
  }).catch((err) => {
    console.error("[listings] Failed to send approved email:", err);
  });
}

export async function sendListingStatusUpdateEmail(input: {
  to: string;
  companyNameEn: string;
  decision: "REQUEST_CHANGES" | "REJECT";
  reason?: string;
}) {
  if (!env.BREVO_API_KEY) return;
  const isReject = input.decision === "REJECT";
  await sendTransactionalEmail({
    to: input.to,
    subject: isReject
      ? `[GoCNScout] Verification Update for ${input.companyNameEn}`
      : `[GoCNScout] Action Needed: Additional Details for ${input.companyNameEn}`,
    html: [
      `<h2>${isReject ? "Verification Could Not Be Approved" : "Additional Details Requested"}</h2>`,
      `<p>Regarding your GoCNScout directory submission for <strong>${escapeHtml(input.companyNameEn)}</strong>:</p>`,
      input.reason ? `<p style="padding:12px;background:#f8fafc;border-left:3px solid #0d9488;">${escapeHtml(input.reason)}</p>` : "",
      isReject
        ? `<p>If your order was paid and cannot pass our Chinese registry verification criteria, please reply to this email for a prompt full refund.</p>`
        : `<p>Please reply to this email or update your submission via your private onboarding link so we can complete review.</p>`,
    ].join(""),
  }).catch((err) => {
    console.error("[listings] Failed to send status update email:", err);
  });
}
