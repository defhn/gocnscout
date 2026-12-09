"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, EyeOff, FileText, FlaskConical, Loader2, RotateCcw, Star, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import type { FactoryImageItem, FeaturedProductItem } from "@/config/supplier-listing";
import { formatUsd } from "@/lib/utils";

export type AdminListingCandidate = {
  id: string;
  slug: string;
  exhibitorName: string;
  exhibitorNameCn: string | null;
  city: string | null;
  industryName: string;
  websiteUrl: string | null;
  listingTier: string | null;
};

export type AdminListingItem = {
  id: string;
  tier: string;
  status: string;
  publishedAt?: string | null;
  amountUsdCents: number;
  billingEmail: string | null;
  companyNameEn: string | null;
  companyNameCn: string | null;
  uscc: string | null;
  usccChecksumValid: boolean;
  officialWebsiteUrl: string | null;
  province: string | null;
  city: string | null;
  industryName: string | null;
  mainProductsText: string | null;
  companyBioEn?: string | null;
  tradeModes?: string[];
  exportMarkets?: string[];
  certifications?: string[];
  certificationsVerified?: boolean;
  isFeatured?: boolean;
  logoUrl?: string | null;
  factoryImagesJson?: FactoryImageItem[] | null;
  featuredProductsJson?: FeaturedProductItem[] | null;
  publicContactLabel: string | null;
  publicContactRole: string | null;
  publicSalesEmail: string | null;
  publicPhone: string | null;
  publicWhatsapp: string | null;
  contactDisplayConsent: boolean;
  contactConsentAt: string | null;
  reviewNotes: string | null;
  createdAt: string;
  submittedAt: string | null;
  supplier: { id: string; slug: string; exhibitorName: string; listingTier: string | null } | null;
  candidates: AdminListingCandidate[];
  licensePreviewUrl: string | null;
  verificationDocPreviews?: Array<{
    key: string;
    fileName: string;
    kind: "license" | "certificate";
    previewUrl: string | null;
  }>;
};

const STATUS_FILTERS = [
  { key: "ALL", label: "全部" },
  { key: "SUBMITTED", label: "待审核" },
  { key: "PAID_PENDING_INTAKE", label: "已付待填表" },
  { key: "FREE_QUEUED", label: "免费候选池" },
  { key: "APPROVED", label: "已上线" },
  { key: "SUSPENDED", label: "已下线隐藏" },
  { key: "REJECTED", label: "已驳回" },
];

export function AdminListingsClient({ initialItems }: { initialItems: AdminListingItem[] }) {
  const [items, setItems] = useState<AdminListingItem[]>(initialItems);
  const [filter, setFilter] = useState("ALL");
  const [selectedMerge, setSelectedMerge] = useState<Record<string, string>>({});
  const [certVerifiedById, setCertVerifiedById] = useState<Record<string, boolean>>({});
  const [featuredById, setFeaturedById] = useState<Record<string, boolean>>({});
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [slugById, setSlugById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creatingTest, setCreatingTest] = useState<string | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [testLinks, setTestLinks] = useState<{ onboardingPath: string; managePath: string; tier: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const visibleItems = filter === "ALL" ? items : items.filter((item) => item.status === filter);

  async function handleSeedCompleteDemos() {
    setSeedingDemo(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/listings/seed-demo", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(`注入示例失败：${json.error || "请先确认已执行 prisma db push"}`);
        return;
      }
      setFilter("SUBMITTED");
      setFeedback("已生成 2 条完整待审示例（含工厂车间图与 4 款产品实拍图：1 条含公开联系方式、1 条仅展示官网），点击「审核通过并同步上线」即可直接在前台查看完整网页！");
      await refreshList();
    } catch {
      setFeedback("网络异常，注入示例失败。");
    } finally {
      setSeedingDemo(false);
    }
  }

  async function handleCreateTestOrder(tier: "VERIFIED_STANDARD" | "VERIFIED_PROFILE") {
    setCreatingTest(tier);
    setFeedback(null);
    setTestLinks(null);
    try {
      const res = await fetch("/api/admin/listings/test-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(`创建测试单失败：${json.error || "未知错误"}`);
        return;
      }
      setTestLinks({ onboardingPath: json.onboardingPath, managePath: json.managePath, tier });
      await refreshList();
    } catch {
      setFeedback("网络异常，创建测试单失败。");
    } finally {
      setCreatingTest(null);
    }
  }

  async function refreshList() {
    const res = await fetch("/api/admin/listings");
    if (res.ok) {
      const json = await res.json();
      setItems(json.items || []);
    }
  }

  async function handleReview(orderId: string, decision: "APPROVE" | "REQUEST_CHANGES" | "REJECT") {
    setBusyId(orderId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/listings/${encodeURIComponent(orderId)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          existingSupplierId: selectedMerge[orderId] || undefined,
          certificationsVerified: Boolean(certVerifiedById[orderId]),
          isFeatured: Boolean(featuredById[orderId]),
          reviewNotes: notesById[orderId] || undefined,
          rejectionReason: decision !== "APPROVE" ? notesById[orderId] || undefined : undefined,
          customSlug: slugById[orderId] || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(`操作失败：${json.error || "未知错误"}`);
        return;
      }
      setFeedback(
        decision === "APPROVE"
          ? `已审核通过并同步上线：/manufacturers/${json.slug}`
          : `已更新状态为 ${json.status}`,
      );
      await refreshList();
    } catch {
      setFeedback("网络异常，请重试。");
    } finally {
      setBusyId(null);
    }
  }

  async function handleLifecycleAction(
    orderId: string,
    action: "HIDE" | "RESTORE" | "DELETE" | "TOGGLE_FEATURED",
    label: string,
  ) {
    if (action === "DELETE" && !window.confirm(`确认彻底删除「${label}」吗？若该页面是入驻新建的厂商页，前台记录也会一并删除且不可恢复。`)) {
      return;
    }
    if (action === "HIDE" && !window.confirm(`确认下线隐藏「${label}」吗？下线后前台页面立即返回 404，可随时恢复上线。`)) {
      return;
    }
    setBusyId(orderId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/listings/${encodeURIComponent(orderId)}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(`操作失败：${json.error || "未知错误"}`);
        return;
      }
      setFeedback(
        action === "HIDE"
          ? `已下线隐藏「${label}」，前台页面与目录缓存已同步移除。`
          : action === "RESTORE"
            ? `已恢复上线「${label}」，前台页面与缓存已同步生效。`
            : action === "TOGGLE_FEATURED"
              ? `已更新「${label}」的地区/行业精选状态（${json.isFeatured ? "已设为精选 Top 3" : "已取消精选"}）。`
              : `已彻底删除「${label}」并刷新前台缓存。`,
      );
      await refreshList();
    } catch {
      setFeedback("网络异常，请重试。");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setFilter(s.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                filter === s.key
                  ? "bg-teal-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s.label} ({s.key === "ALL" ? items.length : items.filter((i) => i.status === s.key).length})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={seedingDemo}
            onClick={handleSeedCompleteDemos}
            className="text-xs"
          >
            {seedingDemo ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            )}
            一键生成 2 条完整待审示例（含工厂与产品图）
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(creatingTest)}
            onClick={() => handleCreateTestOrder("VERIFIED_STANDARD")}
            className="text-xs"
          >
            {creatingTest === "VERIFIED_STANDARD" ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <FlaskConical className="mr-1.5 h-3.5 w-3.5 text-teal-600" />
            )}
            创建 Standard ($39) 测试单
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(creatingTest)}
            onClick={() => handleCreateTestOrder("VERIFIED_PROFILE")}
            className="text-xs border-teal-300 text-teal-800 hover:bg-teal-50"
          >
            {creatingTest === "VERIFIED_PROFILE" ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <FlaskConical className="mr-1.5 h-3.5 w-3.5 text-teal-600" />
            )}
            创建 Profile ($99) 测试单
          </Button>
        </div>
      </div>

      {testLinks ? (
        <div className="rounded-xl border border-teal-300 bg-teal-50 p-4 space-y-2 text-xs text-teal-950">
          <div className="font-bold">
            已创建 {testLinks.tier} 内部测试单（跳过 Stripe 付款），请直接点击下方链接体验用户提单与隐私撤回全流程：
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={testLinks.onboardingPath}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 font-bold !text-white hover:bg-teal-700"
            >
              打开用户资料提交页 (/get-listed/onboarding) <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={testLinks.managePath}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg border border-teal-400 bg-white px-3 py-1.5 font-bold text-teal-900 hover:bg-teal-100"
            >
              打开用户隐私管理页 (/get-listed/manage) <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900">
          {feedback}
        </div>
      ) : null}

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          当前筛选状态下暂无供应商入驻申请。
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => (
            <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-bold text-white">{item.tier}</span>
                    <span className="rounded bg-teal-50 px-2 py-0.5 font-bold text-teal-800">{item.status}</span>
                    {item.isFeatured ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">★ 精选 Top 3</span>
                    ) : null}
                    {item.publishedAt && item.status === "SUBMITTED" ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">L2 修改复审</span>
                    ) : null}
                    <span className="font-semibold text-slate-600">{formatUsd(item.amountUsdCents)}</span>
                    <span className="text-slate-400">
                      提交时间：{new Date(item.submittedAt || item.createdAt).toLocaleString("zh-CN")}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-slate-950">
                    {item.companyNameEn || "(待填写英文名)"}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {item.companyNameCn || "(待填写中文名)"} · {item.city || "-"}, {item.province || "-"} ·{" "}
                    {item.industryName || "-"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {item.officialWebsiteUrl ? (
                    <a
                      href={item.officialWebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      官网 <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                  {item.verificationDocPreviews && item.verificationDocPreviews.length > 0 ? (
                    item.verificationDocPreviews.map((doc, idx) =>
                      doc.previewUrl ? (
                        <a
                          key={`${doc.key}-${idx}`}
                          href={doc.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          <FileText className="h-3.5 w-3.5" /> [{doc.kind}] {doc.fileName}
                        </a>
                      ) : null,
                    )
                  ) : item.licensePreviewUrl ? (
                    <a
                      href={item.licensePreviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <FileText className="h-3.5 w-3.5" /> 查看私有营业执照
                    </a>
                  ) : null}
                  {item.supplier?.slug ? (
                    <Link
                      href={`/manufacturers/${item.supplier.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold !text-white hover:bg-teal-700"
                    >
                      已上线页面 <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                  <div className="font-bold text-slate-700">工商与核验信息</div>
                  <div>
                    USCC：<strong>{item.uscc || "-"}</strong>{" "}
                    {item.uscc ? (
                      <span className={item.usccChecksumValid ? "text-teal-700 font-bold" : "text-rose-600 font-bold"}>
                        ({item.usccChecksumValid ? "校验通过" : "校验异常"})
                      </span>
                    ) : null}
                  </div>
                  <div>账单通知邮箱（私有）：{item.billingEmail || "-"}</div>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                  <div className="font-bold text-slate-700">主营产品概述</div>
                  <p className="text-slate-600 line-clamp-3">{item.mainProductsText || "未填写"}</p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                  <div className="font-bold text-slate-700">
                    可选公开联系方式 ({item.contactDisplayConsent ? "已勾选公开授权" : "未授权 / 留空"})
                  </div>
                  {item.contactDisplayConsent ? (
                    <>
                      <div>联系人/部门：{item.publicContactLabel || "-"} {item.publicContactRole ? `(${item.publicContactRole})` : ""}</div>
                      <div>邮箱：{item.publicSalesEmail || "-"}</div>
                      <div>电话/WA：{item.publicPhone || "-"} / {item.publicWhatsapp || "-"}</div>
                    </>
                  ) : (
                    <p className="text-slate-500">商家选择不公开联系方式，前台仅展示官网链接。</p>
                  )}
                </div>
              </div>

              {/* Expandable full submission preview for admin */}
              {item.companyBioEn ||
              item.logoUrl ||
              (item.factoryImagesJson && item.factoryImagesJson.length > 0) ||
              (item.featuredProductsJson && item.featuredProductsJson.length > 0) ||
              (item.certifications && item.certifications.length > 0) ? (
                <details className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 text-xs">
                  <summary className="cursor-pointer font-bold text-slate-800">
                    查看完整提交资料（简介 / 资质 / Logo / 工厂图 {item.factoryImagesJson?.length || 0} 张 / 产品{" "}
                    {item.featuredProductsJson?.length || 0} 款）
                  </summary>
                  <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
                    {item.companyBioEn ? (
                      <div>
                        <div className="font-bold text-slate-700">英文企业简介</div>
                        <p className="mt-1 whitespace-pre-line text-slate-600">{item.companyBioEn}</p>
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-4 text-slate-600">
                      {item.tradeModes && item.tradeModes.length > 0 ? (
                        <span>合作模式：{item.tradeModes.join(", ")}</span>
                      ) : null}
                      {item.exportMarkets && item.exportMarkets.length > 0 ? (
                        <span>出口市场：{item.exportMarkets.join(", ")}</span>
                      ) : null}
                      {item.certifications && item.certifications.length > 0 ? (
                        <span>资质认证：{item.certifications.join(", ")}</span>
                      ) : null}
                    </div>
                    {item.logoUrl ? (
                      <div>
                        <div className="font-bold text-slate-700 mb-1">Logo</div>
                        <img src={item.logoUrl} alt="Logo" className="h-12 w-12 rounded border bg-white object-contain p-1" />
                      </div>
                    ) : null}
                    {item.factoryImagesJson && item.factoryImagesJson.length > 0 ? (
                      <div>
                        <div className="font-bold text-slate-700 mb-1">工厂/车间图片</div>
                        {item.certifications && item.certifications.length > 0 ? (
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                        checked={certVerifiedById[item.id] ?? Boolean(item.certificationsVerified)}
                        onChange={(e) =>
                          setCertVerifiedById((prev) => ({ ...prev, [item.id]: e.target.checked }))
                        }
                      />
                      <span>
                        已核验上传的认证证书文件（勾选后前台显示 <strong>Certificates Reviewed</strong> 绿标；不勾选则标注为 Self-Declared 自申报）
                      </span>
                    </label>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                          {item.factoryImagesJson.map((img, i) => (
                            <a key={i} href={img.url} target="_blank" rel="noopener noreferrer" className="block">
                              <img src={img.url} alt={img.caption || ""} className="h-16 w-24 rounded border object-cover" />
                            </a>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {item.featuredProductsJson && item.featuredProductsJson.length > 0 ? (
                      <div>
                        <div className="font-bold text-slate-700 mb-1">主打产品卡片</div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {item.featuredProductsJson.map((p, i) => (
                            <div key={i} className="rounded border bg-white p-2">
                              <div className="font-bold text-slate-900">{p.name}</div>
                              <div className="text-[11px] text-slate-500">
                                MOQ: {p.moq || "-"} · Lead Time: {p.leadTime || "-"}
                              </div>
                              {p.summary ? <div className="mt-0.5 text-slate-600">{p.summary}</div> : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </details>
              ) : null}

              {/* Candidate deduplication & review controls */}
              {item.status !== "APPROVED" ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  {item.candidates.length > 0 ? (
                    <div className="space-y-1.5 text-xs">
                      <div className="font-bold text-slate-800">库内疑似同名记录（选择合并目标，或保留默认新建）：</div>
                      <div className="grid gap-1.5">
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`merge-${item.id}`}
                            checked={!selectedMerge[item.id]}
                            onChange={() => setSelectedMerge((prev) => ({ ...prev, [item.id]: "" }))}
                          />
                          <span>新建一条 Supplier 记录</span>
                        </label>
                        {item.candidates.map((cand) => (
                          <label key={cand.id} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`merge-${item.id}`}
                              checked={selectedMerge[item.id] === cand.id}
                              onChange={() => setSelectedMerge((prev) => ({ ...prev, [item.id]: cand.id }))}
                            />
                            <span>
                              合并到：<strong>{cand.exhibitorName}</strong> ({cand.exhibitorNameCn || "-"} ·{" "}
                              {cand.city || "-"} · slug: <code>{cand.slug}</code>)
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="grid gap-3 md:grid-cols-2">
                    <Input
                      value={slugById[item.id] || ""}
                      onChange={(e) => setSlugById((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="可选自定义 slug（留空自动生成）"
                    />
                    <Textarea
                      rows={1}
                      value={notesById[item.id] ?? item.reviewNotes ?? ""}
                      onChange={(e) => setNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="审核备注或退回/驳回原因（驳回时将邮件通知商家）"
                    />
                  </div>

                  {item.certifications && item.certifications.length > 0 ? (
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                        checked={certVerifiedById[item.id] ?? Boolean(item.certificationsVerified)}
                        onChange={(e) =>
                          setCertVerifiedById((prev) => ({ ...prev, [item.id]: e.target.checked }))
                        }
                      />
                      <span>
                        已核验上传的认证证书文件（勾选后前台显示 <strong>Certificates Reviewed</strong> 绿标；不勾选则标注为 Self-Declared 自申报）
                      </span>
                    </label>
                  ) : null}

                  {item.tier !== "FREE_QUEUE" ? (
                    <label className="flex items-center gap-2 text-xs font-semibold text-amber-900 cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-amber-400 text-amber-600"
                        checked={featuredById[item.id] ?? Boolean(item.isFeatured)}
                        onChange={(e) =>
                          setFeaturedById((prev) => ({ ...prev, [item.id]: e.target.checked }))
                        }
                      />
                      <span>
                        设为地区/行业 <strong>精选商家（Featured Verified Top 3）</strong> — 优先展示在城市页、行业页与 /database 最顶部
                      </span>
                    </label>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={busyId === item.id || !item.companyNameEn}
                      onClick={() => handleReview(item.id, "APPROVE")}
                    >
                      {busyId === item.id ? (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                      )}
                      审核通过并同步上线
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() => handleReview(item.id, "REQUEST_CHANGES")}
                    >
                      退回补充资料
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() => handleReview(item.id, "REJECT")}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="mr-1.5 h-4 w-4" />
                      驳回（核验不通过）
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() =>
                        handleLifecycleAction(item.id, "DELETE", item.companyNameEn || item.id)
                      }
                      className="border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                    >
                      <Trash2 className="mr-1.5 h-4 w-4" />
                      删除记录
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <span className="text-xs font-medium text-slate-600">
                    该厂商页当前已上线公开展示，可随时下线隐藏或彻底删除（同步刷新前台与 Sitemap 缓存）。
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() =>
                        handleLifecycleAction(item.id, "TOGGLE_FEATURED", item.companyNameEn || item.id)
                      }
                      className="border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs"
                    >
                      <Star className="mr-1.5 h-3.5 w-3.5" />
                      {item.isFeatured ? "取消精选" : "设为精选 Top 3"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() =>
                        handleLifecycleAction(item.id, "HIDE", item.companyNameEn || item.id)
                      }
                      className="border-amber-300 text-amber-900 hover:bg-amber-50 text-xs"
                    >
                      <EyeOff className="mr-1.5 h-3.5 w-3.5" />
                      下线隐藏（前台 404）
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() =>
                        handleLifecycleAction(item.id, "DELETE", item.companyNameEn || item.id)
                      }
                      className="border-rose-200 text-rose-700 hover:bg-rose-50 text-xs"
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      彻底删除
                    </Button>
                  </div>
                </div>
              )}

              {item.status === "SUSPENDED" ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
                  <span className="text-xs font-semibold text-amber-950">
                    当前状态：已下线隐藏（前台不可访问）。
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyId === item.id}
                    onClick={() =>
                      handleLifecycleAction(item.id, "RESTORE", item.companyNameEn || item.id)
                    }
                    className="border-teal-300 bg-white text-teal-800 hover:bg-teal-50 text-xs"
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    恢复上线
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
