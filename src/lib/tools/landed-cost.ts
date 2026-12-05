export interface LandedCostSupplierInput {
  id: string;
  name: string;
  incoterm: "EXW" | "FOB" | "CIF" | "DDP";
  qty: number;
  unitPriceUsd: number;
  localChinaLogisticsUsd: number;
  intlFreightUsd: number;
  dutyRatePct: number;
  fixedCustomsQcUsd: number;
  toolingSampleUsd: number;
  leadTimeDays: number;
  depositPct: number;
}

export interface LandedCostGlobalInput {
  targetRetailPriceUsd: number;
  platformFeePct: number;
  targetMinMarginPct: number;
}

export interface LandedCostSupplierResult extends LandedCostSupplierInput {
  goodsValueUsd: number;
  estimatedDutyUsd: number;
  totalLandedCostUsd: number;
  trueLandedUnitUsd: number;
  grossProfitPerUnitUsd: number;
  netMarginPct: number;
  upfrontDepositCashUsd: number;
  isLowPriceAnomaly: boolean;
  decision: "GO" | "WATCH" | "SKIP" | "EMPTY";
}

export function calculateLandedCostComparison(
  suppliers: LandedCostSupplierInput[],
  globals: LandedCostGlobalInput,
): { results: LandedCostSupplierResult[]; averageQuotedUnitUsd: number } {
  const validPrices = suppliers.filter((s) => s.qty > 0 && s.unitPriceUsd > 0).map((s) => s.unitPriceUsd);
  const averageQuotedUnitUsd =
    validPrices.length > 0 ? validPrices.reduce((sum, p) => sum + p, 0) / validPrices.length : 0;

  const results = suppliers.map((s): LandedCostSupplierResult => {
    if (s.qty <= 0 || s.unitPriceUsd <= 0) {
      return {
        ...s,
        goodsValueUsd: 0,
        estimatedDutyUsd: 0,
        totalLandedCostUsd: 0,
        trueLandedUnitUsd: 0,
        grossProfitPerUnitUsd: 0,
        netMarginPct: 0,
        upfrontDepositCashUsd: 0,
        isLowPriceAnomaly: false,
        decision: "EMPTY",
      };
    }

    const goodsValueUsd = s.qty * s.unitPriceUsd;
    const estimatedDutyUsd = goodsValueUsd * (Math.max(0, s.dutyRatePct) / 100);
    const totalLandedCostUsd =
      goodsValueUsd +
      Math.max(0, s.localChinaLogisticsUsd) +
      Math.max(0, s.intlFreightUsd) +
      estimatedDutyUsd +
      Math.max(0, s.fixedCustomsQcUsd) +
      Math.max(0, s.toolingSampleUsd);

    const trueLandedUnitUsd = totalLandedCostUsd / s.qty;
    const netRevenuePerUnit = globals.targetRetailPriceUsd * (1 - Math.max(0, globals.platformFeePct) / 100);
    const grossProfitPerUnitUsd = netRevenuePerUnit - trueLandedUnitUsd;
    const netMarginPct = globals.targetRetailPriceUsd > 0 ? (grossProfitPerUnitUsd / globals.targetRetailPriceUsd) * 100 : 0;
    const upfrontDepositCashUsd =
      goodsValueUsd * (Math.max(0, Math.min(100, s.depositPct)) / 100) + Math.max(0, s.toolingSampleUsd);

    const isLowPriceAnomaly = validPrices.length >= 2 && s.unitPriceUsd < averageQuotedUnitUsd * 0.8;

    let decision: "GO" | "WATCH" | "SKIP" = "SKIP";
    if (netMarginPct >= globals.targetMinMarginPct) {
      decision = "GO";
    } else if (netMarginPct >= 15) {
      decision = "WATCH";
    }

    return {
      ...s,
      goodsValueUsd,
      estimatedDutyUsd,
      totalLandedCostUsd,
      trueLandedUnitUsd,
      grossProfitPerUnitUsd,
      netMarginPct,
      upfrontDepositCashUsd,
      isLowPriceAnomaly,
      decision,
    };
  });

  return { results, averageQuotedUnitUsd };
}
