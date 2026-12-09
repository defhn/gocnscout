"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { AntiSpamFields } from "@/components/forms/anti-spam-fields";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { CHINA_PROVINCES, getCitiesForProvince } from "@/config/china-regions";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";
import { trackEvent } from "@/lib/analytics/posthog";

export function FreeQueueForm({ industryOptions = [] }: { industryOptions?: string[] }) {
  const [companyNameCn, setCompanyNameCn] = useState("");
  const [companyNameEn, setCompanyNameEn] = useState("");
  const [uscc, setUscc] = useState("");
  const [officialWebsiteUrl, setOfficialWebsiteUrl] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [customCity, setCustomCity] = useState("");
  const [industryName, setIndustryName] = useState("");
  const [customIndustry, setCustomIndustry] = useState("");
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
  const cityOptions = useMemo(() => getCitiesForProvince(province), [province]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const finalCity = city === "__OTHER__" ? customCity.trim() : city;
      const finalIndustry = industryName === "__OTHER__" ? customIndustry.trim() : industryName;
      const res = await fetch("/api/listings/free-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyNameCn,
          companyNameEn,
          uscc,
          officialWebsiteUrl,
          city: finalCity,
          province,
          industryName: finalIndustry,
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
      trackEvent("listing_free_queue_submitted", {
        province,
        industry: finalIndustry,
      });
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
            onChange={(e) => {
              setUscc(e.target.value);
              const decoded = decodeChineseUscc(e.target.value);
              if (decoded.overallValid && decoded.region?.provinceEn) {
                setProvince(decoded.region.provinceEn);
                const list = getCitiesForProvince(decoded.region.provinceEn);
                if (decoded.region.cityEn && list.some((c) => c.value === decoded.region?.cityEn)) {
                  setCity(decoded.region.cityEn);
                }
              }
            }}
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
        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-slate-700">
          Province / 省市自治区 *
          <select
            required
            className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setCity("");
              setCustomCity("");
            }}
          >
            <option value="">Select province / 请选择省份...</option>
            {CHINA_PROVINCES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.value} ({p.labelZh})
              </option>
            ))}
          </select>
        </label>

        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-slate-700">
          City / 所在城市 *
          <select
            required
            disabled={!province}
            className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 disabled:bg-slate-100"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            <option value="">{province ? "Select city / 请选择城市..." : "Select province first"}</option>
            {cityOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.value} ({c.labelZh})
              </option>
            ))}
            <option value="__OTHER__">Other / 其他城市</option>
          </select>
          {city === "__OTHER__" ? (
            <Input
              required
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
              placeholder="Enter city name (e.g. Kunshan)"
            />
          ) : null}
        </label>

        <label className="grid min-w-0 gap-1.5 text-xs font-semibold text-slate-700">
          Primary Industry / 所属行业 *
          {industryOptions.length > 0 ? (
            <>
              <select
                required
                className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                value={industryName}
                onChange={(e) => setIndustryName(e.target.value)}
              >
                <option value="">Select industry / 请选择行业...</option>
                {industryOptions.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
                <option value="__OTHER__">Other / 其他行业</option>
              </select>
              {industryName === "__OTHER__" ? (
                <Input
                  required
                  value={customIndustry}
                  onChange={(e) => setCustomIndustry(e.target.value)}
                  placeholder="Enter industry name"
                />
              ) : null}
            </>
          ) : (
            <Input
              required
              value={industryName}
              onChange={(e) => setIndustryName(e.target.value)}
              placeholder="e.g. Beauty & Personal Care"
            />
          )}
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
