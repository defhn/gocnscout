"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileSearch,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { decodeBusinessScope, decodeChineseUscc } from "@/lib/tools/uscc-decoder";

const SAMPLES = [
  {
    label: "Demo 1 · Real Shenzhen Factory",
    uscc: "91440300708461136T",
    scope: "一般项目：电子产品及通信设备的研发、生产、制造、销售；货物进出口、技术进出口。",
  },
  {
    label: "Demo 2 · Valid Yiwu Trader (Passes Math)",
    uscc: "91330782MA2ABCD127",
    scope: "一般项目：日用百货销售；工艺品批发；国内贸易代理；互联网销售。",
  },
  {
    label: "Demo 3 · Deliberate Typo Test (Wrong Checksum)",
    uscc: "91330782730337815A",
    scope: "一般项目：服装服饰批发；委托加工。",
  },
];

export function UsccDecoderClient() {
  const [usccInput, setUsccInput] = useState("91440300708461136T");
  const [scopeInput, setScopeInput] = useState(
    "一般项目：电子产品及通信设备的研发、生产、制造、销售；货物进出口、技术进出口。",
  );
  const [usingPresetScope, setUsingPresetScope] = useState(true);

  const uscc = useMemo(() => decodeChineseUscc(usccInput), [usccInput]);
  const scope = useMemo(() => decodeBusinessScope(scopeInput), [scopeInput]);

  function handleUsccChange(nextValue: string) {
    setUsccInput(nextValue);
    // Avoid misleading users by leaving Demo 1's electronics scope paired with a newly pasted USCC
    if (usingPresetScope && nextValue.trim() !== "91440300708461136T") {
      setScopeInput("");
      setUsingPresetScope(false);
    }
  }

  const segPrefix = uscc.normalized.slice(0, 2) || "--";
  const segRegion = uscc.normalized.slice(2, 8) || "------";
  const segOrg = uscc.normalized.slice(8, 17) || "---------";
  const segCheck = uscc.normalized.slice(17, 18) || "-";

  return (
    <div className="space-y-6">
      {/* Quick Demo Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Try real test cases:</span>
        {SAMPLES.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => {
              setUsccInput(s.uscc);
              setScopeInput(s.scope);
              setUsingPresetScope(true);
            }}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 transition-colors cursor-pointer"
          >
            {s.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setUsccInput("");
            setScopeInput("");
            setUsingPresetScope(false);
          }}
          className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          Clear
        </button>
      </div>

      {/* Main 2-Column Interactive Workspace */}
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] items-start">
        {/* Left: Input Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
              1. 18-Digit USCC (统一社会信用代码)
            </label>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Found at the top-left of any Chinese Business License or Proforma Invoice.
            </p>
            <input
              type="text"
              value={usccInput}
              onChange={(e) => handleUsccChange(e.target.value)}
              placeholder="e.g. 91440300708461136T"
              spellCheck={false}
              className="mt-2.5 h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 font-mono text-base font-bold tracking-wider text-slate-950 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Offline format &amp; region decoder — verifies checksum and city code only (does not look up the registered company name online).
            </p>
          </div>

          {/* Live Anatomy Strip */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
              <div className="font-mono text-sm font-black text-slate-900">{segPrefix}</div>
              <div className="text-[10px] text-slate-500">Digits 1–2</div>
              <div className="text-[10px] font-semibold text-teal-700">Entity Type</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
              <div className="font-mono text-sm font-black text-slate-900">{segRegion}</div>
              <div className="text-[10px] text-slate-500">Digits 3–8</div>
              <div className="text-[10px] font-semibold text-teal-700">City / Area</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
              <div className="font-mono text-sm font-black text-slate-900">{segOrg}</div>
              <div className="text-[10px] text-slate-500">Digits 9–17</div>
              <div className="text-[10px] font-semibold text-slate-600">Org Code</div>
            </div>
            <div
              className={`rounded-xl border p-2 ${
                !uscc.normalized
                  ? "border-slate-200 bg-slate-50"
                  : uscc.checksumValid
                    ? "border-teal-300 bg-teal-50"
                    : "border-rose-300 bg-rose-50"
              }`}
            >
              <div className="font-mono text-sm font-black text-slate-900">{segCheck}</div>
              <div className="text-[10px] text-slate-500">Digit 18</div>
              <div
                className={`text-[10px] font-bold ${
                  !uscc.normalized ? "text-slate-600" : uscc.checksumValid ? "text-teal-700" : "text-rose-700"
                }`}
              >
                Mod-31 Check
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
              2. Chinese Business Scope (经营范围 · Optional)
            </label>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Copy Chinese text from the license photo via Google Lens / phone OCR to check factory vs. trading verbs.
            </p>
            <textarea
              value={scopeInput}
              onChange={(e) => {
                setScopeInput(e.target.value);
                setUsingPresetScope(false);
              }}
              rows={4}
              placeholder="Paste Chinese 经营范围 text here (e.g. 一般项目：五金制品生产、制造、销售；货物进出口)..."
              className="mt-2.5 w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
        </div>

        {/* Right: Deterministic Results Panel */}
        <div className="space-y-4">
          {/* Card A: USCC Verification */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  GB 32100-2015 Verification Result
                </div>
                <h2 className="mt-1 text-lg font-extrabold text-slate-950">
                  {!uscc.normalized
                    ? "Waiting for 18-digit USCC"
                    : uscc.overallValid
                      ? "Valid Chinese USCC & Check Digit Verified"
                      : "Invalid or Mismatched USCC"}
                </h2>
              </div>
              {uscc.normalized &&
                (uscc.overallValid ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-extrabold text-teal-800 shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> MATH PASS
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-extrabold text-rose-700 shrink-0">
                    <XCircle className="h-3.5 w-3.5 text-rose-600" /> FAILED
                  </span>
                ))}
            </div>

            {uscc.errors.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 space-y-1">
                {uscc.errors.map((err) => (
                  <p key={err} className="text-xs font-medium text-rose-800 flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600" />
                    <span>{err}</span>
                  </p>
                ))}
              </div>
            )}

            {uscc.normalized && (
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Entity Type (Digits 1–2: {uscc.entityType?.prefix2 || "--"})
                  </div>
                  <div className="font-bold text-slate-950">{uscc.entityType?.labelEn || "Unknown"}</div>
                  <div className="text-[11px] text-slate-500">{uscc.entityType?.labelZh}</div>
                  {uscc.entityType && (
                    <p
                      className={`mt-1 text-[11px] leading-relaxed ${
                        uscc.entityType.riskLevel === "ok"
                          ? "text-teal-800"
                          : uscc.entityType.riskLevel === "warn"
                            ? "text-amber-800 font-semibold"
                            : "text-rose-700 font-semibold"
                      }`}
                    >
                      {uscc.entityType.buyerNote}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-teal-600" /> Founding Region (GB/T 2260: {uscc.region?.code6 || "--"})
                  </div>
                  <div className="font-bold text-slate-950">{uscc.region?.summaryLabel || "Unavailable"}</div>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    Compare against the city claimed on Alibaba/PI. (Note: founding region stays fixed even if an
                    enterprise later relocates — verify current address on GSXT.)
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Card B: Business Scope Classifier */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Business Scope Keyword Analysis
                </div>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-950">{scope.verdictTitle}</h3>
              </div>
              {scope.provided && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                    scope.verdictColor === "teal"
                      ? "bg-teal-50 text-teal-800 border border-teal-200"
                      : scope.verdictColor === "amber"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {scope.hasManufacturing ? "Factory Verbs" : scope.hasOutsourcedProcessing ? "Outsourced" : "No Mfg Verbs"}
                </span>
              )}
            </div>

            {scope.provided && (
              <div className="flex flex-wrap gap-1.5">
                {scope.matchedManufacturing.map((k) => (
                  <span key={k} className="rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                    ✓ Mfg: {k}
                  </span>
                ))}
                {scope.matchedExport.map((k) => (
                  <span key={k} className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    ✓ Export: {k}
                  </span>
                ))}
                {scope.matchedOutsourced.map((k) => (
                  <span key={k} className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    ⚠ Outsourced: {k}
                  </span>
                ))}
                {scope.matchedTrading.map((k) => (
                  <span key={k} className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Trade: {k}
                  </span>
                ))}
                {scope.matchedConsulting.map((k) => (
                  <span key={k} className="rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                    ✕ Shell Flag: {k}
                  </span>
                ))}
              </div>
            )}

            <p className="text-xs leading-relaxed text-slate-600">{scope.caveat}</p>
          </div>

          {/* Card C: Honest Boundary + Direct Paid Funnel */}
          <div className="rounded-2xl border-2 border-slate-900 bg-slate-950 text-white p-5 space-y-3.5 shadow-md">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-400">
              <ShieldAlert className="h-4 w-4" /> What This Free Tool Cannot See Behind Mainland Portals
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              A mathematically valid USCC and manufacturing scope can still belong to a company undergoing{" "}
              <strong className="text-white">Simplified Deregistration</strong>, carrying{" "}
              <strong className="text-white">0 insured employees</strong>, or facing{" "}
              <strong className="text-white">active court enforcements &amp; chattel mortgages</strong> behind China’s
              geo-blocked portals (GSXT / QCC / Court Judgments).
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a
                href={`/api/manual-review/checkout?package=BASIC_IDENTITY_39&supplierUrl=${encodeURIComponent(uscc.normalized || "")}`}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold !text-slate-950 hover:bg-slate-100 transition-colors"
              >
                <CreditCard className="h-3.5 w-3.5" /> Official Identity Check ($39)
              </a>
              <a
                href={`/api/manual-review/checkout?package=RISK_SCREENING_89&supplierUrl=${encodeURIComponent(uscc.normalized || "")}`}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-teal-500 px-4 text-xs font-extrabold !text-slate-950 hover:bg-teal-400 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" /> Full Risk Screening ($89)
              </a>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-400" /> 12–24h English PDF · Supplier never contacted
              </span>
              <Link href="/templates" className="font-semibold text-teal-300 hover:underline inline-flex items-center gap-1">
                <FileSearch className="h-3 w-3" /> Or get $29 DIY License Kit <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
