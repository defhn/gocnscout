"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { AntiSpamFields } from "@/components/forms/anti-spam-fields";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";

export function FreeQueueForm() {
  const [companyNameCn, setCompanyNameCn] = useState("");
  const [companyNameEn, setCompanyNameEn] = useState("");
  const [uscc, setUscc] = useState("");
  const [officialWebsiteUrl, setOfficialWebsiteUrl] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [industryName, setIndustryName] = useState("");
  const [billingEmail, setBillingEmail] = useState("");
  const [mainProductsText, setMainProductsText] = useState("");
  const [companyAuthConfirmed, setCompanyAuthConfirmed] = useState(false);
  const [privacyPolicyAccepted, setPrivacyPolicyAccepted] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const usccCheck = useMemo(() => (uscc.trim() ? decodeChineseUscc(uscc) : null), [uscc]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/listings/free-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyNameCn,
          companyNameEn,
          uscc,
          officialWebsiteUrl,
          city,
          province,
          industryName,
          billingEmail,
          mainProductsText,
          companyAuthConfirmed,
          privacyPolicyAccepted,
          website: honeypot,
          startedAt,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Submission failed. Please check your inputs.");
        return;
      }
      setSubmittedId(json.id || "queued");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-bold text-teal-950">
          <CheckCircle2 className="h-5 w-5 text-teal-600" />
          Submitted to Free Editorial Queue (已进入免费编辑候选池)
        </div>
        <p className="text-sm text-teal-900 leading-relaxed">
          Your company identifiers have been logged for periodic editorial review (typical wait: 60–90 days; text-only
          inclusion without clickable website link). Need 48-hour verification with a crawlable official website link
          and indexable manufacturer page? You can upgrade anytime above.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="hidden" aria-hidden="true">
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      <AntiSpamFields />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Company Name (English) / 企业英文名称 *
          <Input
            required
            value={companyNameEn}
            onChange={(e) => setCompanyNameEn(e.target.value)}
            placeholder="e.g. Ningbo Jind Cosmetics Ltd."
          />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Legal Company Name (Chinese) / 企业中文法定全称 *
          <Input
            required
            value={companyNameCn}
            onChange={(e) => setCompanyNameCn(e.target.value)}
            placeholder="例如：宁波金蒂化妆品有限公司"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          18-Digit USCC / 统一社会信用代码 *
          <Input
            required
            value={uscc}
            onChange={(e) => setUscc(e.target.value)}
            placeholder="e.g. 91330206XXXXXXXXXX"
          />
          {usccCheck ? (
            <span
              className={`text-[11px] font-medium ${
                usccCheck.overallValid ? "text-teal-700" : "text-rose-600"
              }`}
            >
              {usccCheck.overallValid
                ? `Valid GB 32100-2015 checksum · ${usccCheck.region?.cityEn || usccCheck.region?.provinceEn || "China"}`
                : usccCheck.errors[0]}
            </span>
          ) : null}
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Official Website URL / 企业官网 *
          <Input
            required
            value={officialWebsiteUrl}
            onChange={(e) => setOfficialWebsiteUrl(e.target.value)}
            placeholder="https://www.yourcompany.com"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          City / 所在城市 *
          <Input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Ningbo" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Province / 省份
          <Input value={province} onChange={(e) => setProvince(e.target.value)} placeholder="e.g. Zhejiang" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Primary Industry / 所属行业 *
          <Input
            required
            value={industryName}
            onChange={(e) => setIndustryName(e.target.value)}
            placeholder="e.g. Cosmetics & Personal Care"
          />
        </label>
      </div>

      <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
        Notification Email (Internal Only, Never Published) / 审核通知邮箱（绝不公开） *
        <Input
          required
          type="email"
          value={billingEmail}
          onChange={(e) => setBillingEmail(e.target.value)}
          placeholder="operations@yourcompany.com"
        />
      </label>

      <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
        Main Products (Optional) / 主营产品简述
        <Textarea
          rows={2}
          value={mainProductsText}
          onChange={(e) => setMainProductsText(e.target.value)}
          placeholder="OEM/ODM color cosmetics, lipsticks, eyeshadow palettes..."
        />
      </label>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
            checked={companyAuthConfirmed}
            onChange={(e) => setCompanyAuthConfirmed(e.target.checked)}
            required
          />
          <span>
            I confirm I am authorized to submit this company&apos;s public corporate information. (本人确认有权代表该企业提交上述企业基础资料。)
          </span>
        </label>
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
            checked={privacyPolicyAccepted}
            onChange={(e) => setPrivacyPolicyAccepted(e.target.checked)}
            required
          />
          <span>
            I have read and agree to the{" "}
            <a href="/legal/privacy" target="_blank" className="font-semibold text-teal-700 underline">
              Privacy Policy
            </a>{" "}
            and{" "}
            <a href="/data-policy" target="_blank" className="font-semibold text-teal-700 underline">
              Data Policy
            </a>
            .
          </span>
        </label>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div>
        <Button type="submit" variant="outline" disabled={submitting}>
          {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Submit to Free Editorial Queue ($0)
        </Button>
      </div>
    </form>
  );
}
