import { describe, expect, it } from "vitest";
import { calculateLandedCostComparison } from "./landed-cost";
import { computeUsccCheckDigit, decodeBusinessScope, decodeChineseUscc } from "./uscc-decoder";

describe("USCC Decoder (GB 32100-2015 + GB/T 2260)", () => {
  it("validates genuine Chinese enterprise USCCs and resolves exact city & province", () => {
    // 91330782... = Enterprise (91) in Yiwu (330782), Jinhua (3307), Zhejiang (33)
    const prefix17 = "91330782730337815";
    const check = computeUsccCheckDigit(prefix17);
    expect(check).toBeTruthy();

    const decoded = decodeChineseUscc(`${prefix17}${check}`);
    expect(decoded.formatValid).toBe(true);
    expect(decoded.checksumValid).toBe(true);
    expect(decoded.overallValid).toBe(true);
    expect(decoded.entityType?.prefix2).toBe("91");
    expect(decoded.entityType?.riskLevel).toBe("ok");
    expect(decoded.region?.provinceEn).toBe("Zhejiang");
    expect(decoded.region?.cityEn).toBe("Jinhua");
    expect(decoded.region?.areaEn).toBe("Yiwu");
    expect(decoded.region?.areaZh).toBe("义乌市");
  });

  it("verifies real public Tencent Shenzhen USCC (91440300708461136T)", () => {
    const decoded = decodeChineseUscc("91440300708461136T");
    expect(decoded.overallValid).toBe(true);
    expect(decoded.region?.cityEn).toBe("Shenzhen");
    expect(decoded.region?.provinceEn).toBe("Guangdong");
  });

  it("catches altered check digit or forbidden GB 32100-2015 letters (I, O, S, V, Z)", () => {
    const altered = decodeChineseUscc("91440300708461136A");
    expect(altered.formatValid).toBe(true);
    expect(altered.checksumValid).toBe(false);
    expect(altered.overallValid).toBe(false);

    const forbidden = decodeChineseUscc("91440300708461O36T");
    expect(forbidden.formatValid).toBe(false);
    expect(forbidden.errors.some((e) => e.includes("forbidden by GB 32100-2015"))).toBe(true);
  });

  it("flags Individual Business (92) codes with warning", () => {
    const prefix17 = "92330782MA2ABCD12";
    const check = computeUsccCheckDigit(prefix17);
    const decoded = decodeChineseUscc(`${prefix17}${check}`);
    expect(decoded.overallValid).toBe(true);
    expect(decoded.entityType?.prefix2).toBe("92");
    expect(decoded.entityType?.riskLevel).toBe("warn");
  });

  it("extracts valid 18-digit USCCs from messy Chinese labels/fullwidth text and detects 15-digit legacy codes", () => {
    const messy = decodeChineseUscc("统一社会信用代码：９１３３０７８２ＭＡ２ＡＢＣＤ１２７ （1-1）");
    expect(messy.normalized).toBe("91330782MA2ABCD127");
    expect(messy.overallValid).toBe(true);
    expect(messy.region?.areaEn).toBe("Yiwu");

    const legacy = decodeChineseUscc("330782000123456");
    expect(legacy.overallValid).toBe(false);
    expect(legacy.region?.areaEn).toBe("Yiwu");
    expect(legacy.errors[0]).toContain("15-digit legacy");
  });

  it("classifies Chinese business scope verbs accurately without misclassifying 委托加工", () => {
    const factory = decodeBusinessScope("一般项目：针织品生产、制造、加工、销售；货物进出口。");
    expect(factory.verdict).toBe("MANUFACTURING_PERMITTED");
    expect(factory.hasManufacturing).toBe(true);
    expect(factory.hasExportRights).toBe(true);

    const trader = decodeBusinessScope("一般项目：日用百货销售；国内贸易代理；互联网销售。");
    expect(trader.verdict).toBe("TRADING_OR_SALES_ONLY");
    expect(trader.hasManufacturing).toBe(false);

    const outsourced = decodeBusinessScope("一般项目：服装服饰批发；委托加工；技术服务。");
    expect(outsourced.verdict).toBe("OUTSOURCED_OEM_ONLY");
    expect(outsourced.hasOutsourcedProcessing).toBe(true);
    expect(outsourced.hasManufacturing).toBe(false);
  });
});

describe("Landed Cost & Low-Price Anomaly Calculator", () => {
  it("computes true landed unit cost, margin, and flags >20% abnormally low quotes", () => {
    const { results } = calculateLandedCostComparison(
      [
        {
          id: "A",
          name: "Supplier A",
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
          name: "Supplier B",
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
          name: "Supplier C",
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
      ],
      { targetRetailPriceUsd: 29.99, platformFeePct: 32, targetMinMarginPct: 25 },
    );

    expect(results[0].trueLandedUnitUsd).toBeCloseTo(8.63, 2);
    expect(results[0].isLowPriceAnomaly).toBe(false);
    expect(results[0].decision).toBe("GO");

    expect(results[1].trueLandedUnitUsd).toBeCloseTo(7.425, 2);
    expect(results[1].isLowPriceAnomaly).toBe(true); // $4.10 < avg($5.633) * 0.8 ($4.506)
  });
});
