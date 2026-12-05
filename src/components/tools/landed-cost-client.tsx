"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, CreditCard, Download, Sparkles } from "lucide-react";
import Link from "next/link";
import { calculateLandedCostComparison, type LandedCostSupplierInput } from "@/lib/tools/landed-cost";
import { formatUsd } from "@/lib/utils";

const INITIAL_SUPPLIERS: LandedCostSupplierInput[] = [
  {
    id: "A",
    name: "Supplier A (Direct Factory)",
    incoterm: "FOB",
    qty: 1000,
    unitPriceUsd: 5.2,
    localChinaLogisticsUsd: 0,
    intlFreightUsd: 1150,
    dutyRatePct: 25,
    fixedCustomsQcUsd: 730,
    toolingSampleUsd: 250,
    leadTimeDays: 48,
    depositPct: 30,
  },
  {
    id: "B",
    name: "Supplier B (Suspicious Low Quote)",
    incoterm: "EXW",
    qty: 1000,
    unitPriceUsd: 4.1,
    localChinaLogisticsUsd: 420,
    intlFreightUsd: 1150,
    dutyRatePct: 25,
    fixedCustomsQcUsd: 730,
    toolingSampleUsd: 0,
    leadTimeDays: 52,
    depositPct: 50,
  },
  {
    id: "C",
    name: "Supplier C (Turnkey DDP)",
    incoterm: "DDP",
    qty: 1000,
    unitPriceUsd: 7.6,
    localChinaLogisticsUsd: 0,
    intlFreightUsd: 0,
    dutyRatePct: 0,
    fixedCustomsQcUsd: 290,
    toolingSampleUsd: 200,
    leadTimeDays: 42,
    depositPct: 30,
  },
];

export function LandedCostClient() {
  const [retailPrice, setRetailPrice] = useState(29.99);
  const [platformFeePct, setPlatformFeePct] = useState(32);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [suppliers, setSuppliers] = useState<LandedCostSupplierInput[]>(INITIAL_SUPPLIERS);

  const { results, averageQuotedUnitUsd } = useMemo(
    () =>
      calculateLandedCostComparison(suppliers, {
        targetRetailPriceUsd: retailPrice,
        platformFeePct,
        targetMinMarginPct: targetMarginPct,
      }),
    [suppliers, retailPrice, platformFeePct, targetMarginPct],
  );

  const anomalyFound = results.some((r) => r.isLowPriceAnomaly);

  function updateField<K extends keyof LandedCostSupplierInput>(idx: number, field: K, value: LandedCostSupplierInput[K]) {
    setSuppliers((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  }

  return (
    <div className="space-y-6">
      {/* Global Assumptions Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-800">
            1. Selling Price &amp; Margin Target Assumptions
          </div>
          <button
            type="button"
            onClick={() => {
              setRetailPrice(29.99);
              setPlatformFeePct(32);
              setTargetMarginPct(25);
              setSuppliers(INITIAL_SUPPLIERS);
            }}
            className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            Reset Demo Numbers
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Target Retail Price (USD)
            <input
              type="number"
              step="0.01"
              min="0"
              value={retailPrice}
              onChange={(e) => setRetailPrice(Number(e.target.value) || 0)}
              className="h-10 rounded-xl border border-slate-300 bg-blue-50/40 px-3 font-mono font-bold text-slate-950 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Amazon FBA / Marketplace Fee (%)
            <input
              type="number"
              step="0.5"
              min="0"
              max="95"
              value={platformFeePct}
              onChange={(e) => setPlatformFeePct(Number(e.target.value) || 0)}
              className="h-10 rounded-xl border border-slate-300 bg-blue-50/40 px-3 font-mono font-bold text-slate-950 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            Minimum Acceptable Net Margin (%)
            <input
              type="number"
              step="1"
              min="0"
              max="90"
              value={targetMarginPct}
              onChange={(e) => setTargetMarginPct(Number(e.target.value) || 0)}
              className="h-10 rounded-xl border border-slate-300 bg-blue-50/40 px-3 font-mono font-bold text-slate-950 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* 3-Supplier Apples-to-Apples Interactive Matrix */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-[820px] w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-950 text-white">
              <th className="w-[28%] px-4 py-3.5 font-bold uppercase tracking-wider">Quote Component</th>
              {suppliers.map((s, idx) => (
                <th key={s.id} className="w-[24%] px-3 py-3 border-l border-slate-800">
                  <input
                    type="text"
                    value={s.name}
                    onChange={(e) => updateField(idx, "name", e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white focus:border-teal-400 focus:outline-none"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-4 py-2.5 font-semibold text-slate-800">Incoterm Quoted</td>
              {suppliers.map((s, idx) => (
                <td key={s.id} className="px-3 py-2 border-l border-slate-100">
                  <select
                    value={s.incoterm}
                    onChange={(e) => updateField(idx, "incoterm", e.target.value as LandedCostSupplierInput["incoterm"])}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-blue-50/40 px-2.5 text-xs font-bold text-slate-900"
                  >
                    <option value="EXW">EXW (Ex Works)</option>
                    <option value="FOB">FOB (Free On Board)</option>
                    <option value="CIF">CIF (Cost Insurance Freight)</option>
                    <option value="DDP">DDP (Delivered Duty Paid)</option>
                  </select>
                </td>
              ))}
            </tr>
            <NumberRow label="Order Quantity (Units)" field="qty" step={50} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="Quoted Unit Price (USD)" field="unitPriceUsd" step={0.1} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="China Trucking / Export Fee (USD)" field="localChinaLogisticsUsd" step={20} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="International Freight (USD)" field="intlFreightUsd" step={50} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="Import Duty & Tariff Rate (%)" field="dutyRatePct" step={0.5} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="Customs, Brokerage, FBA Prep & QC ($)" field="fixedCustomsQcUsd" step={20} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="Sample / Tooling Fee (USD)" field="toolingSampleUsd" step={25} suppliers={suppliers} onChange={updateField} />
            <NumberRow label="Required Deposit (%)" field="depositPct" step={5} suppliers={suppliers} onChange={updateField} />

            {/* Calculated Outputs */}
            <tr className="bg-slate-50 font-semibold">
              <td className="px-4 py-3 text-slate-700">Estimated Import Duty (USD)</td>
              {results.map((r) => (
                <td key={r.id} className="px-4 py-3 border-l border-slate-200 font-mono text-slate-800">
                  {r.decision === "EMPTY" ? "—" : `$${r.estimatedDutyUsd.toFixed(2)}`}
                </td>
              ))}
            </tr>
            <tr className="bg-teal-50 font-extrabold">
              <td className="px-4 py-3.5 text-teal-950">TRUE LANDED COST / UNIT (USD)</td>
              {results.map((r) => (
                <td key={r.id} className="px-4 py-3.5 border-l border-teal-100 font-mono text-base text-teal-900">
                  {r.decision === "EMPTY" ? "—" : `$${r.trueLandedUnitUsd.toFixed(2)}`}
                </td>
              ))}
            </tr>
            <tr className="bg-slate-50 font-semibold">
              <td className="px-4 py-3 text-slate-700">Net Profit Margin (%) &amp; Deposit Cash Needed</td>
              {results.map((r) => (
                <td key={r.id} className="px-4 py-3 border-l border-slate-200 font-mono text-slate-900">
                  {r.decision === "EMPTY"
                    ? "—"
                    : `${r.netMarginPct.toFixed(1)}% · Upfront $${r.upfrontDepositCashUsd.toFixed(0)}`}
                </td>
              ))}
            </tr>
            <tr className="bg-white font-bold">
              <td className="px-4 py-3.5 text-slate-900">Low-Price Trap &amp; Decision Signal</td>
              {results.map((r) => (
                <td key={r.id} className="px-4 py-3.5 border-l border-slate-100">
                  {r.decision === "EMPTY" ? (
                    <span className="text-slate-400">—</span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          r.decision === "GO"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : r.decision === "WATCH"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {r.decision}
                      </span>
                      {r.isLowPriceAnomaly && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-800">
                          <AlertTriangle className="h-3 w-3" /> &gt;20% Below Avg (${averageQuotedUnitUsd.toFixed(2)})
                        </span>
                      )}
                    </div>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Anomaly Alert + Conversion Funnel */}
      <div className="grid gap-4 md:grid-cols-2">
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            anomalyFound ? "border-rose-200 bg-rose-50/70" : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-800">
            <AlertTriangle className="h-4 w-4 text-rose-600" />
            {anomalyFound ? "Abnormally Low Quote Flagged (>20% Below Avg)" : "Check Legal Health Before Paying Deposit"}
          </div>
          <p className="text-xs leading-relaxed text-slate-700">
            {anomalyFound
              ? "In Chinese sourcing, quotes >20% below group average are frequently distressed factories desperate for cash flow (court debt, labor disputes, simplified deregistration) or classic bait-and-switch material downgrades."
              : "Never decide strictly on unit price. Before wiring your 30% deposit, verify the factory isn't carrying court enforcement orders or 0 insured employees."}
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/manual-review/checkout?package=RISK_SCREENING_89"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-extrabold !text-white hover:bg-teal-700 transition-colors"
            >
              <CreditCard className="h-3.5 w-3.5" /> Screen This Factory ($89 · 24h)
            </a>
            <Link
              href="/pricing"
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              Compare $39–$249 Tiers
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-slate-900 bg-slate-950 text-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-teal-400">
            <Sparkles className="h-4 w-4" /> Need 5-Supplier + Multi-SKU CBM Allocation?
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            Upgrade to our <strong className="text-white">Kit 1 Excel/Google Sheets Workbook ({formatUsd(1900)})</strong>{" "}
            for 5-supplier quote matrices, multi-SKU ocean/air freight allocation by CBM, tariff-shock stress testing,
            and copy-paste English+Chinese RFQ negotiation scripts — <strong className="text-teal-300">100% auto-credited</strong> toward any $89+ human check for 14 days.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/api/templates/checkout?code=LANDED_COST_RFQ"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-500 px-4 text-xs font-extrabold !text-slate-950 hover:bg-teal-400 transition-colors"
            >
              <Download className="h-3.5 w-3.5" /> Download Kit 1 Excel + RFQ ($19)
            </a>
            <Link
              href="/templates"
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-bold !text-slate-200 hover:bg-slate-800"
            >
              See $49 All-in-One Vault <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
        100% deterministic math — zero external API calls, nothing saved on our servers.
      </p>
    </div>
  );
}

function NumberRow({
  label,
  field,
  step,
  suppliers,
  onChange,
}: {
  label: string;
  field: Exclude<keyof LandedCostSupplierInput, "id" | "name" | "incoterm">;
  step: number;
  suppliers: LandedCostSupplierInput[];
  onChange: <K extends keyof LandedCostSupplierInput>(idx: number, f: K, v: LandedCostSupplierInput[K]) => void;
}) {
  return (
    <tr>
      <td className="px-4 py-2 font-medium text-slate-700">{label}</td>
      {suppliers.map((s, idx) => (
        <td key={s.id} className="px-3 py-1.5 border-l border-slate-100">
          <input
            type="number"
            min="0"
            step={step}
            value={s[field]}
            onChange={(e) => onChange(idx, field, Number(e.target.value) || 0)}
            className="h-9 w-full rounded-lg border border-slate-300 bg-blue-50/40 px-2.5 font-mono text-xs font-bold text-slate-950 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </td>
      ))}
    </tr>
  );
}
