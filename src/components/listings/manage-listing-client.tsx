"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { hasAnyPublicContact } from "@/config/supplier-listing";

export function ManageListingClient({
  token,
  isSessionAccess = false,
  initial,
}: {
  token: string;
  isSessionAccess?: boolean;
  initial: {
    id: string;
    tier: string;
    status: string;
    companyNameEn: string | null;
    companyNameCn: string | null;
    liveSlug: string | null;
    expiresAt: string | null;
    publicContactLabel: string | null;
    publicContactRole: string | null;
    publicSalesEmail: string | null;
    publicPhone: string | null;
    publicWhatsapp: string | null;
    contactDisplayConsent: boolean;
  };
}) {
  const [publicContactLabel, setPublicContactLabel] = useState(initial.publicContactLabel || "");
  const [publicContactRole, setPublicContactRole] = useState(initial.publicContactRole || "");
  const [publicSalesEmail, setPublicSalesEmail] = useState(initial.publicSalesEmail || "");
  const [publicPhone, setPublicPhone] = useState(initial.publicPhone || "");
  const [publicWhatsapp, setPublicWhatsapp] = useState(initial.publicWhatsapp || "");
  const [contactDisplayConsent, setContactDisplayConsent] = useState(initial.contactDisplayConsent);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const anyContact = hasAnyPublicContact({
    publicContactLabel,
    publicContactRole,
    publicSalesEmail,
    publicPhone,
    publicWhatsapp,
  });

  async function sendPatch(action: "UPDATE_CONTACT" | "WITHDRAW_CONTACT") {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/listings/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action,
          publicContactLabel: action === "WITHDRAW_CONTACT" ? undefined : publicContactLabel,
          publicContactRole: action === "WITHDRAW_CONTACT" ? undefined : publicContactRole,
          publicSalesEmail: action === "WITHDRAW_CONTACT" ? undefined : publicSalesEmail,
          publicPhone: action === "WITHDRAW_CONTACT" ? undefined : publicPhone,
          publicWhatsapp: action === "WITHDRAW_CONTACT" ? undefined : publicWhatsapp,
          contactDisplayConsent: action === "WITHDRAW_CONTACT" ? false : contactDisplayConsent,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Update failed.");
        return;
      }
      if (json.withdrawn) {
        setPublicContactLabel("");
        setPublicContactRole("");
        setPublicSalesEmail("");
        setPublicPhone("");
        setPublicWhatsapp("");
        setContactDisplayConsent(false);
        setMessage("Public contact display consent withdrawn. All contact fields have been erased from your public page.");
      } else {
        setMessage("Public business contact preferences saved and synchronized.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
              {initial.tier} · Status: {initial.status}
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-950">
              {initial.companyNameEn || "Pending Company Profile"}
            </h1>
            {initial.companyNameCn ? <p className="text-xs text-slate-500">{initial.companyNameCn}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={
                isSessionAccess
                  ? `/get-listed/onboarding?session_id=${encodeURIComponent(token)}`
                  : `/get-listed/onboarding?token=${encodeURIComponent(token)}`
              }
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Edit Full Profile
            </Link>
            {initial.liveSlug ? (
              <Link
                href={`/manufacturers/${initial.liveSlug}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold !text-white hover:bg-teal-700"
              >
                View Live Page <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
        {initial.expiresAt ? (
          <p className="text-xs text-slate-500">
            Verification period valid through: <strong>{new Date(initial.expiresAt).toLocaleDateString("en-US")}</strong>
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-950">
              Optional Public Business Contact &amp; Consent Controls (公开联系方式管理与一键撤回)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update optional contact details or withdraw public display consent at any time. Your corporate profile and
              official website link remain active even if all contact fields are removed.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => sendPatch("WITHDRAW_CONTACT")}
            className="border-rose-200 text-rose-700 hover:bg-rose-50"
          >
            <ShieldOff className="mr-1.5 h-4 w-4" />
            Withdraw &amp; Hide All Contacts
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Contact Name / Department (Optional)
            <Input value={publicContactLabel} onChange={(e) => setPublicContactLabel(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Role / Title (Optional)
            <Input value={publicContactRole} onChange={(e) => setPublicContactRole(e.target.value)} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Public Business Email
            <Input type="email" value={publicSalesEmail} onChange={(e) => setPublicSalesEmail(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Business Phone
            <Input value={publicPhone} onChange={(e) => setPublicPhone(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Business WhatsApp
            <Input value={publicWhatsapp} onChange={(e) => setPublicWhatsapp(e.target.value)} />
          </label>
        </div>

        {anyContact ? (
          <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-amber-400 text-teal-600"
              checked={contactDisplayConsent}
              onChange={(e) => setContactDisplayConsent(e.target.checked)}
            />
            <span>
              I explicitly consent to GoCNScout publicly displaying the contact details entered above on our
              manufacturer profile page.
            </span>
          </label>
        ) : null}

        {message ? (
          <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {message}
          </div>
        ) : null}
        {error ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        <div>
          <Button type="button" disabled={saving} onClick={() => sendPatch("UPDATE_CONTACT")}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save Contact Preferences
          </Button>
        </div>
      </div>
    </div>
  );
}
