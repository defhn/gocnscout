"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileText,
  FileUp,
  ImagePlus,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { CHINA_PROVINCES, getCitiesForProvince } from "@/config/china-regions";
import {
  CERTIFICATION_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  COMPANY_TYPE_OPTIONS,
  EXPORT_MARKET_OPTIONS,
  FACTORY_PHOTO_CATEGORIES,
  hasAnyPublicContact,
  TRADE_MODE_OPTIONS,
  type FactoryImageItem,
  type FeaturedProductItem,
  type VerificationDocItem,
} from "@/config/supplier-listing";
import { compressImageForUpload } from "@/lib/image-compress";
import { decodeChineseUscc } from "@/lib/tools/uscc-decoder";
import { trackEvent } from "@/lib/analytics/posthog";

export type OnboardingInitialOrder = {
  id: string;
  tier: "VERIFIED_STANDARD" | "VERIFIED_PROFILE";
  status: string;
  isIdentityLocked?: boolean;
  companyNameCn: string | null;
  companyNameEn: string | null;
  uscc: string | null;
  officialWebsiteUrl: string | null;
  registeredAddressEn: string | null;
  province: string | null;
  city: string | null;
  industryName: string | null;
  companyTypeEn: string | null;
  companySizeEn: string | null;
  foundedYear: number | null;
  registeredCapital: string | null;
  tradeModes: string[];
  mainProductsText: string | null;
  productKeywordsEn: string[];
  companyBioEn: string | null;
  exportMarkets: string[];
  certifications: string[];
  logoUrl: string | null;
  factoryImages: FactoryImageItem[];
  featuredProducts: FeaturedProductItem[];
  licensePrivateFileKey: string | null;
  verificationDocs?: VerificationDocItem[];
  publicContactLabel: string | null;
  publicContactRole: string | null;
  publicSalesEmail: string | null;
  publicPhone: string | null;
  publicWhatsapp: string | null;
  contactDisplayConsent: boolean;
  liveSlug: string | null;
};

export function OnboardingFormClient({
  order,
  sessionId,
  manageToken,
  industryOptions = [],
}: {
  order: OnboardingInitialOrder;
  sessionId?: string;
  manageToken?: string;
  industryOptions?: string[];
}) {
  const isProfileTier = order.tier === "VERIFIED_PROFILE";
  const isIdentityLocked = Boolean(order.isIdentityLocked);

  const initialProvince = order.province || "";
  const initialCityList = getCitiesForProvince(initialProvince);
  const initialCityInList = initialCityList.some((c) => c.value === order.city);
  const initialIndustryInList = Boolean(order.industryName && industryOptions.includes(order.industryName));

  const [companyNameCn, setCompanyNameCn] = useState(order.companyNameCn || "");
  const [companyNameEn, setCompanyNameEn] = useState(order.companyNameEn || "");
  const [uscc, setUscc] = useState(order.uscc || "");
  const [officialWebsiteUrl, setOfficialWebsiteUrl] = useState(order.officialWebsiteUrl || "");
  const [province, setProvince] = useState(initialProvince);
  const [city, setCity] = useState(
    !order.city ? "" : initialCityInList ? order.city : "__OTHER__",
  );
  const [customCity, setCustomCity] = useState(
    order.city && !initialCityInList ? order.city : "",
  );
  const [registeredAddressEn, setRegisteredAddressEn] = useState(order.registeredAddressEn || "");
  const [industryName, setIndustryName] = useState(
    !order.industryName
      ? ""
      : industryOptions.length === 0 || initialIndustryInList
        ? order.industryName
        : "__OTHER__",
  );
  const [customIndustry, setCustomIndustry] = useState(
    order.industryName && industryOptions.length > 0 && !initialIndustryInList ? order.industryName : "",
  );
  const [companyTypeEn, setCompanyTypeEn] = useState(order.companyTypeEn || COMPANY_TYPE_OPTIONS[0]);
  const [companySizeEn, setCompanySizeEn] = useState(order.companySizeEn || "");
  const [foundedYear, setFoundedYear] = useState(order.foundedYear ? String(order.foundedYear) : "");
  const [registeredCapital, setRegisteredCapital] = useState(order.registeredCapital || "");
  const [tradeModes, setTradeModes] = useState<string[]>(order.tradeModes || []);
  const [mainProductsText, setMainProductsText] = useState(order.mainProductsText || "");
  const [keywordsInput, setKeywordsInput] = useState((order.productKeywordsEn || []).join(", "));
  const [companyBioEn, setCompanyBioEn] = useState(order.companyBioEn || "");
  const [exportMarkets, setExportMarkets] = useState<string[]>(order.exportMarkets || []);

  const initialPresetCerts = (order.certifications || []).filter((c) =>
    (CERTIFICATION_OPTIONS as readonly string[]).includes(c),
  );
  const initialCustomCerts = (order.certifications || []).filter(
    (c) => !(CERTIFICATION_OPTIONS as readonly string[]).includes(c),
  );
  const [selectedCerts, setSelectedCerts] = useState<string[]>(initialPresetCerts);
  const [customCertsInput, setCustomCertsInput] = useState(initialCustomCerts.join(", "));

  const [logoUrl, setLogoUrl] = useState(order.logoUrl || "");
  const [factoryImages, setFactoryImages] = useState<FactoryImageItem[]>(order.factoryImages || []);
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProductItem[]>(order.featuredProducts || []);
  const [verificationDocs, setVerificationDocs] = useState<VerificationDocItem[]>(
    order.verificationDocs ||
      (order.licensePrivateFileKey
        ? [{ key: order.licensePrivateFileKey, fileName: "Business License", kind: "license" }]
        : []),
  );

  // Strictly optional public business contact
  const [publicContactLabel, setPublicContactLabel] = useState(order.publicContactLabel || "");
  const [publicContactRole, setPublicContactRole] = useState(order.publicContactRole || "");
  const [publicSalesEmail, setPublicSalesEmail] = useState(order.publicSalesEmail || "");
  const [publicPhone, setPublicPhone] = useState(order.publicPhone || "");
  const [publicWhatsapp, setPublicWhatsapp] = useState(order.publicWhatsapp || "");

  const [contactDisplayConsent, setContactDisplayConsent] = useState(order.contactDisplayConsent);
  const [companyAuthConfirmed, setCompanyAuthConfirmed] = useState(false);
  const [privacyPolicyAccepted, setPrivacyPolicyAccepted] = useState(false);

  const [uploadingKind, setUploadingKind] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(order.status === "SUBMITTED");
  const [draftRestored, setDraftRestored] = useState(false);

  const draftKey = `gocnscout_listing_draft_${order.id}`;

  useEffect(() => {
    if (order.status === "SUBMITTED" || typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(draftKey);
        if (!raw) return;
        const saved = JSON.parse(raw) as Record<string, unknown>;
        if (typeof saved.companyBioEn === "string" && !order.companyBioEn) setCompanyBioEn(saved.companyBioEn);
        if (typeof saved.mainProductsText === "string" && !order.mainProductsText) setMainProductsText(saved.mainProductsText);
        if (Array.isArray(saved.factoryImages) && factoryImages.length === 0) {
          setFactoryImages(saved.factoryImages as FactoryImageItem[]);
        }
        if (Array.isArray(saved.featuredProducts) && featuredProducts.length === 0) {
          setFeaturedProducts(saved.featuredProducts as FeaturedProductItem[]);
        }
        setDraftRestored(true);
      } catch {
        // Ignore malformed local draft
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  useEffect(() => {
    if (submitted || typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          draftKey,
          JSON.stringify({
            mainProductsText,
            companyBioEn,
            factoryImages,
            featuredProducts,
          }),
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [draftKey, submitted, mainProductsText, companyBioEn, factoryImages, featuredProducts]);

  function moveItem<T>(list: T[], from: number, delta: -1 | 1, setter: (next: T[]) => void) {
    const to = from + delta;
    if (to < 0 || to >= list.length) return;
    const copy = [...list];
    const [picked] = copy.splice(from, 1);
    copy.splice(to, 0, picked);
    setter(copy);
  }

  const usccCheck = useMemo(() => (uscc.trim() ? decodeChineseUscc(uscc) : null), [uscc]);
  const cityOptions = useMemo(() => getCitiesForProvince(province), [province]);
  const anyContactEntered = hasAnyPublicContact({
    publicContactLabel,
    publicContactRole,
    publicSalesEmail,
    publicPhone,
    publicWhatsapp,
  });

  function toggleArrayValue(list: string[], value: string, setter: (next: string[]) => void) {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  }

  async function uploadFile(file: File, kind: "logo" | "factory" | "product" | "license" | "certificate") {
    setError(null);
    setUploadingKind(kind);
    try {
      const preparedFile =
        kind === "logo" || kind === "factory" || kind === "product"
          ? await compressImageForUpload(file, {
              maxDimension: kind === "logo" ? 512 : 1600,
              quality: 0.84,
            })
          : file;

      const form = new FormData();
      form.append("file", preparedFile);
      form.append("kind", kind);
      if (sessionId) form.append("sessionId", sessionId);
      if (manageToken) form.append("manageToken", manageToken);

      const res = await fetch("/api/listings/onboarding/upload", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "File upload failed.");
        return null;
      }
      return json as { key: string; url?: string; fileName?: string; kind?: string };
    } catch {
      setError("Network error while uploading file.");
      return null;
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleMultiDocUpload(files: FileList | null, kind: "license" | "certificate") {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, 8 - verificationDocs.length);
    const list = Array.from(files).slice(0, remaining);
    for (const file of list) {
      const uploaded = await uploadFile(file, kind);
      if (uploaded?.key) {
        setVerificationDocs((prev) => [
          ...prev,
          {
            key: uploaded.key,
            fileName: uploaded.fileName || file.name,
            kind,
          },
        ]);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const finalCity = city === "__OTHER__" ? customCity.trim() : city;
      const finalIndustry = industryName === "__OTHER__" ? customIndustry.trim() : industryName;
      const productKeywordsEn = keywordsInput
        .split(/[,，\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);
      const customCerts = customCertsInput
        .split(/[,，\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const certifications = Array.from(new Set([...selectedCerts, ...customCerts])).slice(0, 20);

      const res = await fetch("/api/listings/onboarding/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          manageToken,
          companyNameCn,
          companyNameEn,
          uscc,
          officialWebsiteUrl,
          province,
          city: finalCity,
          registeredAddressEn,
          industryName: finalIndustry,
          companyTypeEn,
          companySizeEn,
          foundedYear,
          registeredCapital,
          tradeModes,
          mainProductsText,
          productKeywordsEn,
          companyBioEn,
          exportMarkets,
          certifications,
          logoUrl: isProfileTier ? logoUrl : undefined,
          factoryImages: isProfileTier ? factoryImages : [],
          featuredProducts: isProfileTier
            ? featuredProducts.filter((p) => p.name.trim().length > 0)
            : [],
          licensePrivateFileKey: verificationDocs.find((d) => d.kind === "license")?.key || undefined,
          verificationDocs,
          publicContactLabel: anyContactEntered ? publicContactLabel : undefined,
          publicContactRole: anyContactEntered ? publicContactRole : undefined,
          publicSalesEmail: anyContactEntered ? publicSalesEmail : undefined,
          publicPhone: anyContactEntered ? publicPhone : undefined,
          publicWhatsapp: anyContactEntered ? publicWhatsapp : undefined,
          contactDisplayConsent: anyContactEntered ? contactDisplayConsent : false,
          companyAuthConfirmed,
          privacyPolicyAccepted,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Please check all required fields.");
        return;
      }
      setSubmitted(true);
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore
      }
      trackEvent("listing_onboarding_submitted", {
        tier: order.tier,
        is_re_review: isIdentityLocked,
        contact_opt_in: anyContactEntered && contactDisplayConsent,
        docs_count: verificationDocs.length,
      });
    } catch {
      setError("Network error while submitting profile.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 md:p-8 space-y-4">
        <div className="flex items-center gap-2 text-lg font-extrabold text-teal-950">
          <CheckCircle2 className="h-6 w-6 text-teal-600" />
          {isIdentityLocked
            ? "Profile Update Submitted for Re-Review (修改已提交复审，审核通过前前台保持原版本)"
            : "Profile Submitted — 48-Hour Editorial Verification Started (资料已提交，进入 48 小时人工核验)"}
        </div>
        <p className="text-sm text-teal-900 leading-relaxed">
          {isIdentityLocked
            ? "Your live manufacturer page remains online with the previously verified version while our editorial desk reviews your updated products, photos, or certificates within 48 hours."
            : "Our analyst team is verifying your 18-digit USCC, official domain consistency, and any uploaded certificates. Once approved, we will email your live manufacturer URL to your private billing email."}
        </p>
        {order.liveSlug ? (
          <p className="text-sm font-semibold text-teal-900">
            Live Page:{" "}
            <Link href={`/manufacturers/${order.liveSlug}`} className="underline">
              /manufacturers/{order.liveSlug}
            </Link>
          </p>
        ) : null}
        <div className="pt-2 flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={() => setSubmitted(false)}>
            Edit Submitted Details
          </Button>
          {manageToken || sessionId ? (
            <Link
              href={
                manageToken
                  ? `/get-listed/manage?token=${encodeURIComponent(manageToken)}`
                  : `/get-listed/manage?session_id=${encodeURIComponent(sessionId!)}`
              }
              className="inline-flex h-10 items-center rounded-xl bg-teal-600 px-4 text-xs font-bold !text-white hover:bg-teal-700"
            >
              Open Privacy &amp; Status Manager
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Draft Auto-Save Notice */}
      {draftRestored ? (
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs text-teal-900">
          Restored your unsaved local draft automatically. Edits are auto-saved in this browser while you fill out the form.
        </div>
      ) : null}

      {/* L1 Identity Lock Banner when already published */}
      {isIdentityLocked ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <Lock className="h-4 w-4 text-amber-700" />
            Core Identity Locked After Verification (核心主体与官网已审核锁定)
          </div>
          <p className="leading-relaxed">
            To protect buyer trust, verified legal company name, 18-digit USCC, official website domain, province/city,
            and primary industry cannot be self-edited after approval. You may still update your company bio, products,
            factory photos, or upload new certificates below — updates will be re-reviewed within 48 hours before
            updating your live page. Need to change your legal name or domain? Email{" "}
            <strong>gerry@gocnscout.com</strong>.
          </p>
        </div>
      ) : null}

      {/* Section A: Corporate Identity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-extrabold text-slate-950">
            1. Corporate Identity &amp; Verification (企业工商与基础资料 · 必填)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Public corporate registry data used to verify active operating status and prevent duplicates.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Company Name (English) / 企业英文名称 *
            <Input
              required
              disabled={isIdentityLocked}
              className={isIdentityLocked ? "bg-slate-100 cursor-not-allowed" : ""}
              value={companyNameEn}
              onChange={(e) => setCompanyNameEn(e.target.value)}
              placeholder="e.g. Ningbo Jind Cosmetics Ltd."
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Legal Company Name (Chinese) / 企业中文法定全称 *
            <Input
              required
              disabled={isIdentityLocked}
              className={isIdentityLocked ? "bg-slate-100 cursor-not-allowed" : ""}
              value={companyNameCn}
              onChange={(e) => setCompanyNameCn(e.target.value)}
              placeholder="例如：宁波金蒂化妆品有限公司"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            18-Digit USCC / 统一社会信用代码（输入后自动匹配省市） *
            <Input
              required
              disabled={isIdentityLocked}
              className={isIdentityLocked ? "bg-slate-100 cursor-not-allowed" : ""}
              value={uscc}
              onChange={(e) => {
                setUscc(e.target.value);
                const decoded = decodeChineseUscc(e.target.value);
                if (decoded.overallValid && decoded.region?.provinceEn) {
                  setProvince(decoded.region.provinceEn);
                  const list = getCitiesForProvince(decoded.region.provinceEn);
                  if (decoded.region.cityEn && list.some((c) => c.value === decoded.region?.cityEn)) {
                    setCity(decoded.region.cityEn);
                    setCustomCity("");
                  } else if (decoded.region.cityEn) {
                    setCity("__OTHER__");
                    setCustomCity(decoded.region.cityEn);
                  }
                }
              }}
              placeholder="91330206XXXXXXXXXX"
            />
            {usccCheck ? (
              <span
                className={`text-[11px] font-medium ${
                  usccCheck.overallValid ? "text-teal-700" : "text-rose-600"
                }`}
              >
                {usccCheck.overallValid
                  ? `✓ GB 32100-2015 check digit passed (${usccCheck.region?.cityEn || usccCheck.region?.provinceEn || "China"})`
                  : usccCheck.errors[0]}
              </span>
            ) : null}
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Official Website URL / 企业官网（将发布为可抓取外链） *
            <Input
              required
              disabled={isIdentityLocked}
              className={isIdentityLocked ? "bg-slate-100 cursor-not-allowed" : ""}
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
              disabled={isIdentityLocked}
              className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 disabled:bg-slate-100 disabled:cursor-not-allowed"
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
              disabled={isIdentityLocked || !province}
              className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 disabled:bg-slate-100 disabled:cursor-not-allowed"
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
                disabled={isIdentityLocked}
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
                  disabled={isIdentityLocked}
                  className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 disabled:bg-slate-100 disabled:cursor-not-allowed"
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
                    disabled={isIdentityLocked}
                    value={customIndustry}
                    onChange={(e) => setCustomIndustry(e.target.value)}
                    placeholder="Enter industry name"
                  />
                ) : null}
              </>
            ) : (
              <Input
                required
                disabled={isIdentityLocked}
                value={industryName}
                onChange={(e) => setIndustryName(e.target.value)}
                placeholder="e.g. Beauty & Personal Care"
              />
            )}
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Company Type / 企业类型
            <select
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              value={companyTypeEn}
              onChange={(e) => setCompanyTypeEn(e.target.value)}
            >
              {COMPANY_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Company Size / 企业规模
            <select
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              value={companySizeEn}
              onChange={(e) => setCompanySizeEn(e.target.value)}
            >
              <option value="">Select size...</option>
              {COMPANY_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Founded Year / 成立年份
            <Input
              type="number"
              min={1949}
              max={2026}
              value={foundedYear}
              onChange={(e) => setFoundedYear(e.target.value)}
              placeholder="e.g. 2012"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Registered Capital (Optional) / 注册资本
            <Input
              value={registeredCapital}
              onChange={(e) => setRegisteredCapital(e.target.value)}
              placeholder="e.g. 10,000,000 RMB"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Factory / Business Address (English, Optional) / 英文工厂地址
            <Input
              value={registeredAddressEn}
              onChange={(e) => setRegisteredAddressEn(e.target.value)}
              placeholder="Beilun District, Ningbo, Zhejiang, China"
            />
          </label>
        </div>

        {/* Multi-file Private Verification Documents (License + Certificates) */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-800">
                Private Verification Documents ({verificationDocs.length}/8 · Internal Audit Only / 营业执照与认证证书多文件上传，仅后台核验绝不公开)
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Upload your Business License (optional) and any ISO / CE / UL / BSCI / FDA certificates (supports multiple PDF/JPG/PNG files, max 8MB each) to earn the <strong>Certificates Reviewed</strong> badge.
              </p>
            </div>
            {verificationDocs.length < 8 ? (
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingKind === "license" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileUp className="h-3.5 w-3.5" />
                  )}
                  <span>Upload License</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => handleMultiDocUpload(e.target.files, "license")}
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100">
                  {uploadingKind === "certificate" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileUp className="h-3.5 w-3.5" />
                  )}
                  <span>Upload Certificates (Multi)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => handleMultiDocUpload(e.target.files, "certificate")}
                  />
                </label>
              </div>
            ) : null}
          </div>

          {verificationDocs.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {verificationDocs.map((doc, idx) => (
                <div
                  key={`${doc.key}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 text-teal-600 shrink-0" />
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 shrink-0">
                      {doc.kind}
                    </span>
                    <span className="truncate font-medium text-slate-800">{doc.fileName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVerificationDocs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    aria-label="Remove document"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* Section B: Capabilities, Products & Media */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-extrabold text-slate-950">
            2. Products, Capabilities &amp; Showcase (主营产品与英文介绍)
          </h2>
        </div>

        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Main Products Summary (English) / 主营产品英文概述 *
          <Textarea
            required
            rows={3}
            value={mainProductsText}
            onChange={(e) => setMainProductsText(e.target.value)}
            placeholder="Describe your core OEM/ODM product lines, materials, and manufacturing focus..."
          />
        </label>

        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Product Keywords (comma separated) / 产品关键词（逗号分隔）
          <Input
            value={keywordsInput}
            onChange={(e) => setKeywordsInput(e.target.value)}
            placeholder="OEM Lipstick, Eyeshadow Palette, Private Label Cosmetics"
          />
        </label>

        {/* Certifications Quick-Select + Custom */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">
            Certifications / 体系与产品认证（勾选后可在上方上传对应证书 PDF/图片供审核打标）
          </div>
          <div className="flex flex-wrap gap-2">
            {CERTIFICATION_OPTIONS.map((cert) => (
              <button
                key={cert}
                type="button"
                onClick={() => toggleArrayValue(selectedCerts, cert, setSelectedCerts)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  selectedCerts.includes(cert)
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {cert}
              </button>
            ))}
          </div>
          <Input
            value={customCertsInput}
            onChange={(e) => setCustomCertsInput(e.target.value)}
            placeholder="Other certifications (comma separated, e.g. IATF 16949, Halal, Kosher)"
          />
        </div>

        <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
          Company &amp; Production Overview (English) / 英文企业与产能深度介绍
          <Textarea
            rows={4}
            value={companyBioEn}
            onChange={(e) => setCompanyBioEn(e.target.value)}
            placeholder="Share workshop area, production lines, QC procedures, R&D capabilities, and typical MOQ/lead times..."
          />
        </label>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">Trade Modes / 合作模式</div>
          <div className="flex flex-wrap gap-2">
            {TRADE_MODE_OPTIONS.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => toggleArrayValue(tradeModes, mode, setTradeModes)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  tradeModes.includes(mode)
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">Primary Export Markets / 主要出口市场</div>
          <div className="flex flex-wrap gap-2">
            {EXPORT_MARKET_OPTIONS.map((market) => (
              <button
                key={market}
                type="button"
                onClick={() => toggleArrayValue(exportMarkets, market, setExportMarkets)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  exportMarkets.includes(market)
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {market}
              </button>
            ))}
          </div>
        </div>

        {isProfileTier ? (
          <div className="pt-4 border-t border-slate-100 space-y-6">
            {/* Logo */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Company Logo"
                    className="h-12 w-12 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900">Company Logo (Verified Profile)</div>
                  <div className="text-[11px] text-slate-500">PNG, JPG, or WebP (max 5MB)</div>
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                {uploadingKind === "logo" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                <span>{logoUrl ? "Change Logo" : "Upload Logo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const uploaded = await uploadFile(file, "logo");
                    if (uploaded?.url) setLogoUrl(uploaded.url);
                  }}
                />
              </label>
            </div>

            {/* Factory Photos (up to 10) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Factory &amp; Production Photos ({factoryImages.length}/10 · Auto-compressed to WebP)
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Tag each photo by facility area (Production Line, QC Lab, Warehouse) and add a short English caption. Avoid identifiable employee faces.
                  </p>
                </div>
                {factoryImages.length < 10 ? (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100">
                    {uploadingKind === "factory" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                    <span>Add Photos</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const files = e.target.files;
                        if (!files) return;
                        const remaining = Math.max(0, 10 - factoryImages.length);
                        for (const file of Array.from(files).slice(0, remaining)) {
                          const uploaded = await uploadFile(file, "factory");
                          if (uploaded?.url) {
                            setFactoryImages((prev) => [
                              ...prev,
                              { key: uploaded.key, url: uploaded.url!, category: "Production Line", caption: "" },
                            ]);
                          }
                        }
                      }}
                    />
                  </label>
                ) : null}
              </div>

              {factoryImages.length > 0 ? (
                <div className="grid gap-3">
                  {factoryImages.map((img, idx) => (
                    <div
                      key={`${img.url}-${idx}`}
                      className="grid gap-3 sm:grid-cols-[96px_1fr_auto] items-center rounded-xl border border-slate-200 bg-slate-50/40 p-3"
                    >
                      <img src={img.url} alt="" className="h-20 w-24 rounded-lg object-cover bg-slate-100 border border-slate-200" />
                      <div className="grid gap-2 sm:grid-cols-[180px_1fr]">
                        <select
                          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                          value={img.category || "Production Line"}
                          onChange={(e) => {
                            const next = [...factoryImages];
                            next[idx] = { ...next[idx], category: e.target.value };
                            setFactoryImages(next);
                          }}
                        >
                          {FACTORY_PHOTO_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <Input
                          value={img.caption || ""}
                          onChange={(e) => {
                            const next = [...factoryImages];
                            next[idx] = { ...next[idx], caption: e.target.value };
                            setFactoryImages(next);
                          }}
                          placeholder="Photo caption (e.g. 100,000-Class Cleanroom Automated Filling Line)"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(factoryImages, idx, -1, setFactoryImages)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                          aria-label="Move photo up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === factoryImages.length - 1}
                          onClick={() => moveItem(factoryImages, idx, 1, setFactoryImages)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                          aria-label="Move photo down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFactoryImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                          aria-label="Remove photo"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Featured Products (up to 10) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Featured Products ({featuredProducts.length}/10 · Photo Preview, FOB Price &amp; Specs)
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Highlight top OEM/ODM SKUs with product photo, photo note, MOQ, FOB price range, customization options, and optional deep link to your product page.
                  </p>
                </div>
                {featuredProducts.length < 10 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setFeaturedProducts((prev) => [
                        ...prev,
                        {
                          name: "",
                          moq: "",
                          leadTime: "",
                          priceRange: "",
                          customization: "",
                          productUrl: "",
                          imageCaption: "",
                          summary: "",
                          imageUrl: "",
                        },
                      ])
                    }
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Product
                  </Button>
                ) : null}
              </div>

              {featuredProducts.map((prod, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">Product #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(featuredProducts, idx, -1, setFeaturedProducts)}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        aria-label="Move product up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === featuredProducts.length - 1}
                        onClick={() => moveItem(featuredProducts, idx, 1, setFeaturedProducts)}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        aria-label="Move product down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeaturedProducts((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>

                  {/* Product Photo Preview + Upload */}
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
                    {prod.imageUrl ? (
                      <img
                        src={prod.imageUrl}
                        alt={prod.name || "Product preview"}
                        className="h-16 w-20 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                      />
                    ) : (
                      <div className="h-16 w-20 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-[200px] space-y-1.5">
                      <Input
                        value={prod.imageCaption || ""}
                        onChange={(e) => {
                          const next = [...featuredProducts];
                          next[idx] = { ...next[idx], imageCaption: e.target.value };
                          setFeaturedProducts(next);
                        }}
                        placeholder="Photo caption / highlight (e.g. Brushed aluminum tube · matte finish)"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                          {uploadingKind === "product" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImagePlus className="h-3.5 w-3.5" />
                          )}
                          <span>{prod.imageUrl ? "Replace Photo" : "Upload Product Photo"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const uploaded = await uploadFile(file, "product");
                              if (uploaded?.url) {
                                const next = [...featuredProducts];
                                next[idx] = { ...next[idx], imageUrl: uploaded.url };
                                setFeaturedProducts(next);
                              }
                            }}
                          />
                        </label>
                        {prod.imageUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...featuredProducts];
                              next[idx] = { ...next[idx], imageUrl: "" };
                              setFeaturedProducts(next);
                            }}
                            className="text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            Remove Photo
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      value={prod.name}
                      onChange={(e) => {
                        const next = [...featuredProducts];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setFeaturedProducts(next);
                      }}
                      placeholder="Product Name *"
                    />
                    <Input
                      value={prod.priceRange || ""}
                      onChange={(e) => {
                        const next = [...featuredProducts];
                        next[idx] = { ...next[idx], priceRange: e.target.value };
                        setFeaturedProducts(next);
                      }}
                      placeholder="FOB Price Range (e.g. $1.80 - $2.40/pc)"
                    />
                    <Input
                      value={prod.moq || ""}
                      onChange={(e) => {
                        const next = [...featuredProducts];
                        next[idx] = { ...next[idx], moq: e.target.value };
                        setFeaturedProducts(next);
                      }}
                      placeholder="MOQ (e.g. 1,000 pcs)"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      value={prod.leadTime || ""}
                      onChange={(e) => {
                        const next = [...featuredProducts];
                        next[idx] = { ...next[idx], leadTime: e.target.value };
                        setFeaturedProducts(next);
                      }}
                      placeholder="Lead Time (e.g. 25 days)"
                    />
                    <Input
                      value={prod.customization || ""}
                      onChange={(e) => {
                        const next = [...featuredProducts];
                        next[idx] = { ...next[idx], customization: e.target.value };
                        setFeaturedProducts(next);
                      }}
                      placeholder="Customization (e.g. Logo / Packaging / Color)"
                    />
                    <Input
                      value={prod.productUrl || ""}
                      onChange={(e) => {
                        const next = [...featuredProducts];
                        next[idx] = { ...next[idx], productUrl: e.target.value };
                        setFeaturedProducts(next);
                      }}
                      placeholder="Official Product URL (Optional)"
                    />
                  </div>

                  <Textarea
                    rows={2}
                    value={prod.summary || ""}
                    onChange={(e) => {
                      const next = [...featuredProducts];
                      next[idx] = { ...next[idx], summary: e.target.value };
                      setFeaturedProducts(next);
                    }}
                    placeholder="Detailed specs, materials, test compliance, or packaging notes..."
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Section C: 100% Optional Public Business Contact */}
      <section className="rounded-2xl border border-teal-200 bg-white p-6 space-y-4">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-3">
          <Lock className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-extrabold text-slate-950">
              3. Optional Public Business Contact (公开商务联系方式 · 100% 自愿选填)
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              <strong>You may leave every field below completely blank.</strong> Your Stripe billing email is never
              published. Only fill in corporate business contacts (such as <code>sales@company.com</code>) if you
              explicitly want overseas buyers to see them on your profile page. You can remove them anytime.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Contact Name or Department (Optional) / 联系人或部门名称
            <Input
              value={publicContactLabel}
              onChange={(e) => setPublicContactLabel(e.target.value)}
              placeholder="e.g. Export Sales Team"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Title / Role (Optional) / 职位
            <Input
              value={publicContactRole}
              onChange={(e) => setPublicContactRole(e.target.value)}
              placeholder="e.g. Overseas OEM Desk"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Public Business Email (Optional) / 公开业务邮箱
            <Input
              type="email"
              value={publicSalesEmail}
              onChange={(e) => setPublicSalesEmail(e.target.value)}
              placeholder="sales@yourcompany.com"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Business Phone (Optional) / 企业公开固话
            <Input
              value={publicPhone}
              onChange={(e) => setPublicPhone(e.target.value)}
              placeholder="+86-574-XXXXXXXX"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Business WhatsApp (Optional) / 商务 WhatsApp
            <Input
              value={publicWhatsapp}
              onChange={(e) => setPublicWhatsapp(e.target.value)}
              placeholder="+86-1XX-XXXX-XXXX"
            />
          </label>
        </div>

        {anyContactEntered ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-amber-400 text-teal-600"
                checked={contactDisplayConsent}
                onChange={(e) => setContactDisplayConsent(e.target.checked)}
                required
              />
              <span className="leading-relaxed">
                <strong>Separate Public Display Consent (单独公开授权声明):</strong> I confirm that I am authorized to
                disclose the optional contact details entered above and explicitly consent to GoCNScout publicly
                displaying them on our manufacturer profile page. I understand I can withdraw this consent and erase
                these contact details at any time.
              </span>
            </label>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            No optional contact fields entered — your profile will display your corporate profile and clickable official
            website only.
          </p>
        )}
      </section>

      {/* Section D: Corporate Authorization & Privacy */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-xs text-slate-700">
        <div className="flex items-center gap-2 font-extrabold text-slate-950 text-sm">
          <ShieldCheck className="h-4 w-4 text-teal-600" />
          4. Corporate Authorization &amp; Privacy Confirmation (企业授权与隐私确认)
        </div>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
            checked={companyAuthConfirmed}
            onChange={(e) => setCompanyAuthConfirmed(e.target.checked)}
            required
          />
          <span>
            I confirm I am authorized to submit this company&apos;s corporate profile, official website, and uploaded
            images for verification and public B2B directory display on GoCNScout.
          </span>
        </label>
        <label className="flex items-start gap-2.5 cursor-pointer">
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
              Data Protection Policy
            </a>
            .
          </span>
        </label>

        {error ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        <div className="pt-2">
          <Button type="submit" disabled={submitting || Boolean(uploadingKind)} className="h-11 px-6">
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isIdentityLocked ? "Submit Updates for 48-Hour Re-Review" : "Submit for 48-Hour Verification"}
          </Button>
        </div>
      </section>
    </form>
  );
}
