import gbDataRaw from "./gb2260-data.json";

const gbData = gbDataRaw as {
  p: Record<string, string>;
  c: Record<string, string>;
  a: Record<string, string>;
};

export const USCC_CHARSET = "0123456789ABCDEFGHJKLMNPQRTUWXY";
export const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];
export const USCC_FORBIDDEN_CHARS = new Set(["I", "O", "S", "V", "Z"]);

const PROVINCE_EN: Record<string, string> = {
  "11": "Beijing",
  "12": "Tianjin",
  "13": "Hebei",
  "14": "Shanxi",
  "15": "Inner Mongolia",
  "21": "Liaoning",
  "22": "Jilin",
  "23": "Heilongjiang",
  "31": "Shanghai",
  "32": "Jiangsu",
  "33": "Zhejiang",
  "34": "Anhui",
  "35": "Fujian",
  "36": "Jiangxi",
  "37": "Shandong",
  "41": "Henan",
  "42": "Hubei",
  "43": "Hunan",
  "44": "Guangdong",
  "45": "Guangxi",
  "46": "Hainan",
  "50": "Chongqing",
  "51": "Sichuan",
  "52": "Guizhou",
  "53": "Yunnan",
  "54": "Tibet",
  "61": "Shaanxi",
  "62": "Gansu",
  "63": "Qinghai",
  "64": "Ningxia",
  "65": "Xinjiang",
};

const CITY_EN: Record<string, string> = {
  "1301": "Shijiazhuang",
  "1302": "Tangshan",
  "1306": "Baoding",
  "1309": "Cangzhou",
  "1310": "Langfang",
  "1401": "Taiyuan",
  "2101": "Shenyang",
  "2102": "Dalian",
  "2201": "Changchun",
  "2301": "Harbin",
  "3201": "Nanjing",
  "3202": "Wuxi",
  "3203": "Xuzhou",
  "3204": "Changzhou",
  "3205": "Suzhou",
  "3206": "Nantong",
  "3207": "Lianyungang",
  "3209": "Yancheng",
  "3210": "Yangzhou",
  "3211": "Zhenjiang",
  "3212": "Taizhou (Jiangsu)",
  "3301": "Hangzhou",
  "3302": "Ningbo",
  "3303": "Wenzhou",
  "3304": "Jiaxing",
  "3305": "Huzhou",
  "3306": "Shaoxing",
  "3307": "Jinhua",
  "3308": "Quzhou",
  "3309": "Zhoushan",
  "3310": "Taizhou (Zhejiang)",
  "3311": "Lishui",
  "3401": "Hefei",
  "3402": "Wuhu",
  "3501": "Fuzhou",
  "3502": "Xiamen",
  "3503": "Putian",
  "3505": "Quanzhou",
  "3506": "Zhangzhou",
  "3601": "Nanchang",
  "3607": "Ganzhou",
  "3701": "Jinan",
  "3702": "Qingdao",
  "3703": "Zibo",
  "3706": "Yantai",
  "3707": "Weifang",
  "3709": "Tai'an",
  "3710": "Weihai",
  "3713": "Linyi",
  "4101": "Zhengzhou",
  "4103": "Luoyang",
  "4201": "Wuhan",
  "4301": "Changsha",
  "4401": "Guangzhou",
  "4403": "Shenzhen",
  "4404": "Zhuhai",
  "4405": "Shantou",
  "4406": "Foshan",
  "4407": "Jiangmen",
  "4412": "Zhaoqing",
  "4413": "Huizhou",
  "4417": "Yangjiang",
  "4419": "Dongguan",
  "4420": "Zhongshan",
  "4451": "Chaozhou",
  "4452": "Jieyang",
  "4501": "Nanning",
  "5101": "Chengdu",
  "5201": "Guiyang",
  "5301": "Kunming",
  "6101": "Xi'an",
};

const EXPORT_HUB_AREAS_EN: Record<string, string> = {
  "320281": "Jiangyin",
  "320282": "Yixing",
  "320581": "Changshu",
  "320582": "Zhangjiagang",
  "320583": "Kunshan",
  "320585": "Taicang",
  "330281": "Yuyao",
  "330282": "Cixi",
  "330381": "Ruian",
  "330382": "Yueqing",
  "330782": "Yiwu",
  "330783": "Dongyang",
  "330784": "Yongkang",
  "331081": "Wenling",
  "331082": "Linhai",
  "350581": "Shishi",
  "350582": "Jinjiang",
  "350583": "Nan'an",
  "440606": "Shunde",
  "440605": "Nanhai",
};

export interface UsccEntityTypeInfo {
  prefix2: string;
  labelEn: string;
  labelZh: string;
  riskLevel: "ok" | "warn" | "danger";
  buyerNote: string;
}

export interface UsccDecodeResult {
  rawInput: string;
  normalized: string;
  formatValid: boolean;
  checksumValid: boolean;
  overallValid: boolean;
  expectedCheckDigit: string | null;
  actualCheckDigit: string | null;
  errors: string[];
  entityType: UsccEntityTypeInfo | null;
  region: {
    code6: string;
    provinceCode: string;
    provinceEn: string | null;
    provinceZh: string | null;
    cityCode: string;
    cityEn: string | null;
    cityZh: string | null;
    areaEn: string | null;
    areaZh: string | null;
    summaryLabel: string;
  } | null;
  organizationCode9: string | null;
}

export interface BusinessScopeDecodeResult {
  provided: boolean;
  verdict:
    | "NOT_PROVIDED"
    | "MANUFACTURING_PERMITTED"
    | "OUTSOURCED_OEM_ONLY"
    | "TRADING_OR_SALES_ONLY"
    | "CONSULTING_OR_SHELL";
  verdictTitle: string;
  verdictColor: "slate" | "teal" | "amber" | "rose";
  hasManufacturing: boolean;
  hasExportRights: boolean;
  hasTradingTerms: boolean;
  hasOutsourcedProcessing: boolean;
  hasConsultingOnlySignals: boolean;
  matchedManufacturing: string[];
  matchedExport: string[];
  matchedTrading: string[];
  matchedOutsourced: string[];
  matchedConsulting: string[];
  caveat: string;
}

export function computeUsccCheckDigit(prefix17: string): string | null {
  if (prefix17.length !== 17) return null;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const idx = USCC_CHARSET.indexOf(prefix17[i]);
    if (idx === -1) return null;
    sum += idx * USCC_WEIGHTS[i];
  }
  const mod = 31 - (sum % 31);
  const checkIdx = mod === 31 ? 0 : mod;
  return USCC_CHARSET[checkIdx];
}

function classifyEntityType(prefix2: string): UsccEntityTypeInfo {
  switch (prefix2) {
    case "91":
      return {
        prefix2,
        labelEn: "Registered Enterprise (LLC / Corporation)",
        labelZh: "企业（有限责任公司 / 股份有限公司）",
        riskLevel: "ok",
        buyerNote: "Standard commercial corporate entity type used by real export factories and trading companies.",
      };
    case "92":
      return {
        prefix2,
        labelEn: "Individual Business (Sole Proprietor / Micro-Shop)",
        labelZh: "个体工商户",
        riskLevel: "warn",
        buyerNote:
          "Warning: Not a limited liability company. Usually a micro workshop, stall, or sole proprietor with limited export capacity.",
      };
    case "93":
      return {
        prefix2,
        labelEn: "Farmers' Professional Cooperative",
        labelZh: "农民专业合作社",
        riskLevel: "warn",
        buyerNote: "Agricultural cooperative entity; verify direct export credentials before ordering.",
      };
    default: {
      const regBody = prefix2[0];
      if (regBody === "1") {
        return {
          prefix2,
          labelEn: "Government Organ / Public Institution",
          labelZh: "机构编制 / 机关事业单位",
          riskLevel: "danger",
          buyerNote: "Non-commercial government or public entity code — not a normal commercial supplier.",
        };
      }
      if (regBody === "5") {
        return {
          prefix2,
          labelEn: "Civil / Social Organization (NGO)",
          labelZh: "民政社会组织",
          riskLevel: "danger",
          buyerNote: "Social/non-profit organization code — cannot legally operate as a standard manufacturing exporter.",
        };
      }
      return {
        prefix2,
        labelEn: "Other / Non-Standard Registration Code",
        labelZh: "其他或非标准登记主体",
        riskLevel: "warn",
        buyerNote: "Unusual registration prefix for a commercial Chinese exporter; verify on official GSXT records.",
      };
    }
  }
}

export function normalizeInputString(rawInput: string): {
  cleaned: string;
  extractedFromText: boolean;
  isLegacy15: boolean;
} {
  // Convert full-width ASCII (e.g., ９１４４...) to half-width and strip copy punctuation
  const halfWidth = rawInput.replace(/[\uFF01-\uFF5E]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
  );
  const direct = halfWidth.replace(/[\s\-_]+/g, "").toUpperCase();

  // If user pasted labels around the code (e.g. "统一社会信用代码：91440300708461136T"), extract the 18-char code
  if (direct.length !== 18) {
    const match18 = halfWidth.toUpperCase().match(/(?<![0-9A-Z])([0-9A-Z]{18})(?![0-9A-Z])/);
    if (match18) {
      return { cleaned: match18[1], extractedFromText: true, isLegacy15: false };
    }
    const match15 = halfWidth.match(/(?<!\d)(\d{15})(?!\d)/);
    if (match15) {
      return { cleaned: match15[1], extractedFromText: direct.length !== 15, isLegacy15: true };
    }
  }

  return { cleaned: direct, extractedFromText: false, isLegacy15: /^\d{15}$/.test(direct) };
}

export function decodeChineseUscc(rawInput: string): UsccDecodeResult {
  const { cleaned: normalized, isLegacy15 } = normalizeInputString(rawInput);
  const errors: string[] = [];

  if (!normalized) {
    return {
      rawInput,
      normalized: "",
      formatValid: false,
      checksumValid: false,
      overallValid: false,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      errors: ["Enter an 18-character Unified Social Credit Code (统一社会信用代码) to verify."],
      entityType: null,
      region: null,
      organizationCode9: null,
    };
  }

  if (isLegacy15) {
    errors.push(
      "Detected a 15-digit legacy Registration Number (工商注册号, pre-2015 format). Request the supplier's updated 18-digit Unified Social Credit Code (统一社会信用代码) from their current Business License.",
    );
  } else if (normalized.length !== 18) {
    errors.push(`Must be exactly 18 characters (received ${normalized.length}).`);
  }

  const invalidChars: string[] = [];
  for (const ch of normalized) {
    if (USCC_FORBIDDEN_CHARS.has(ch)) {
      invalidChars.push(`${ch} (forbidden by GB 32100-2015 — check OCR for 0/1/2/5)`);
    } else if (!USCC_CHARSET.includes(ch)) {
      invalidChars.push(ch);
    }
  }
  if (invalidChars.length > 0) {
    errors.push(`Invalid character(s): ${Array.from(new Set(invalidChars)).join(", ")}.`);
  }

  const formatValid = normalized.length === 18 && invalidChars.length === 0;
  const actualCheckDigit = formatValid ? normalized[17] : null;
  const expectedCheckDigit = formatValid ? computeUsccCheckDigit(normalized.slice(0, 17)) : null;
  const checksumValid = Boolean(formatValid && expectedCheckDigit && actualCheckDigit === expectedCheckDigit);

  if (formatValid && !checksumValid) {
    errors.push(
      `Mod-31 check digit mismatch: digit #18 is "${actualCheckDigit}", expected "${expectedCheckDigit}". Likely OCR/typing error (or non-standard legacy transition code).`,
    );
  }

  const prefix2 = normalized.slice(0, 2);
  const entityType =
    !isLegacy15 && normalized.length >= 2 && /^[0-9A-Z]{2}$/.test(prefix2) ? classifyEntityType(prefix2) : null;

  let region: UsccDecodeResult["region"] = null;
  const code6 = isLegacy15 ? normalized.slice(0, 6) : normalized.slice(2, 8);
  if (/^\d{6}$/.test(code6)) {
    const provinceCode = code6.slice(0, 2);
    const cityCode = code6.slice(0, 4);
    const provinceZh = gbData.p[provinceCode] ?? null;
    const provinceEn = PROVINCE_EN[provinceCode] ?? null;
    const rawCityZh = gbData.c[cityCode] ?? null;
    const cityZh = rawCityZh && rawCityZh !== "市辖区" && rawCityZh !== "县" ? rawCityZh : null;
    const cityEn = CITY_EN[cityCode] ?? null;
    const areaZh = gbData.a[code6] ?? null;
    const areaEn = EXPORT_HUB_AREAS_EN[code6] ?? null;

    const parts: string[] = [];
    if (areaEn || areaZh) {
      parts.push(areaEn && areaZh ? `${areaEn} (${areaZh})` : areaEn || areaZh || "");
    }
    if (cityEn || cityZh) {
      const cityLabel = cityEn && cityZh ? `${cityEn} (${cityZh})` : cityEn || cityZh || "";
      if (!parts.includes(cityLabel)) parts.push(cityLabel);
    }
    if (provinceEn || provinceZh) {
      parts.push(provinceEn && provinceZh ? `${provinceEn} (${provinceZh})` : provinceEn || provinceZh || "");
    }

    if (parts.length === 0) {
      errors.push(`Digits 3–8 ("${code6}") do not match a standard Chinese GB/T 2260 province/city code.`);
    }

    region = {
      code6,
      provinceCode,
      provinceEn,
      provinceZh,
      cityCode,
      cityEn,
      cityZh,
      areaEn,
      areaZh,
      summaryLabel: parts.length > 0 ? parts.join(", ") : `Unrecognized code (${code6})`,
    };
  }

  return {
    rawInput,
    normalized,
    formatValid,
    checksumValid,
    overallValid: formatValid && checksumValid && Boolean(region && (region.provinceZh || region.provinceEn)),
    expectedCheckDigit,
    actualCheckDigit,
    errors,
    entityType,
    region,
    organizationCode9: formatValid ? normalized.slice(8, 17) : null,
  };
}

const MANUFACTURING_TERMS = ["生产", "制造", "加工", "组装", "装配", "锻造", "铸造", "注塑", "冲压", "缝制", "纺织", "印染", "研发"];
const EXPORT_TERMS = ["货物进出口", "技术进出口", "进出口业务", "进出口"];
const TRADING_TERMS = ["销售", "批发", "零售", "贸易", "国内贸易", "电子商务", "网上销售", "供应链管理", "采购代理"];
const OUTSOURCED_TERMS = ["委托加工", "委托生产", "委外加工"];
const CONSULTING_TERMS = ["信息咨询", "商务咨询", "企业管理咨询", "技术咨询", "市场营销策划", "软件开发", "文化传播"];

export function decodeBusinessScope(rawScope: string): BusinessScopeDecodeResult {
  const text = rawScope.trim();
  if (!text) {
    return {
      provided: false,
      verdict: "NOT_PROVIDED",
      verdictTitle: "Business Scope Not Entered (Optional)",
      verdictColor: "slate",
      hasManufacturing: false,
      hasExportRights: false,
      hasTradingTerms: false,
      hasOutsourcedProcessing: false,
      hasConsultingOnlySignals: false,
      matchedManufacturing: [],
      matchedExport: [],
      matchedTrading: [],
      matchedOutsourced: [],
      matchedConsulting: [],
      caveat: "Paste the Chinese '经营范围' text from the Business License to detect factory vs. trading company keywords.",
    };
  }

  const matchedOutsourced = OUTSOURCED_TERMS.filter((t) => text.includes(t));
  // Strip out "委托加工"/"委托生产" before checking direct manufacturing so outsourced OEM isn't misread as in-house factory
  const cleanedForMfg = OUTSOURCED_TERMS.reduce((acc, term) => acc.replaceAll(term, ""), text);
  const matchedManufacturing = MANUFACTURING_TERMS.filter((t) => cleanedForMfg.includes(t));
  const matchedExport = EXPORT_TERMS.filter((t) => text.includes(t));
  const matchedTrading = TRADING_TERMS.filter((t) => text.includes(t));
  const matchedConsulting = CONSULTING_TERMS.filter((t) => text.includes(t));

  const hasManufacturing = matchedManufacturing.length > 0;
  const hasExportRights = matchedExport.length > 0;
  const hasTradingTerms = matchedTrading.length > 0;
  const hasOutsourcedProcessing = matchedOutsourced.length > 0;
  const hasConsultingOnlySignals = matchedConsulting.length > 0 && !hasManufacturing && !hasTradingTerms;

  if (hasManufacturing) {
    return {
      provided: true,
      verdict: "MANUFACTURING_PERMITTED",
      verdictTitle: "Manufacturing Verbs Detected in Registered Scope",
      verdictColor: "teal",
      hasManufacturing,
      hasExportRights,
      hasTradingTerms,
      hasOutsourcedProcessing,
      hasConsultingOnlySignals,
      matchedManufacturing,
      matchedExport,
      matchedTrading,
      matchedOutsourced,
      matchedConsulting,
      caveat: hasExportRights
        ? "Statutory scope permits both manufacturing and direct import/export. Still confirm active plant operations (live video walkthrough) and verify they have 0 deregistration notices, insured staff > 0, and no severe court enforcements."
        : "Statutory scope permits manufacturing, but no explicit import/export clause ('货物进出口') was detected — they may export via a third-party trading agent (verify payment beneficiary before deposit).",
    };
  }

  if (hasOutsourcedProcessing) {
    return {
      provided: true,
      verdict: "OUTSOURCED_OEM_ONLY",
      verdictTitle: "Outsourced Processing Only (委托加工 / OEM) — Likely No In-House Factory",
      verdictColor: "amber",
      hasManufacturing,
      hasExportRights,
      hasTradingTerms,
      hasOutsourcedProcessing,
      hasConsultingOnlySignals,
      matchedManufacturing,
      matchedExport,
      matchedTrading,
      matchedOutsourced,
      matchedConsulting,
      caveat:
        "Terms like '委托加工/委托生产' indicate subcontracted/outsourced production rather than operating their own factory floor. Ask who physically manufactures your SKU.",
    };
  }

  if (hasTradingTerms) {
    return {
      provided: true,
      verdict: "TRADING_OR_SALES_ONLY",
      verdictTitle: "Trading / Sales Scope Only — No Manufacturing Verbs Found",
      verdictColor: "amber",
      hasManufacturing,
      hasExportRights,
      hasTradingTerms,
      hasOutsourcedProcessing,
      hasConsultingOnlySignals,
      matchedManufacturing,
      matchedExport,
      matchedTrading,
      matchedOutsourced,
      matchedConsulting,
      caveat:
        "Only commercial/trading terms (e.g., 销售/批发/贸易/电子商务) were found without manufacturing verbs (生产/制造/加工). In China, a company legally cannot issue VAT manufacturing invoices or claim direct factory status without manufacturing scope.",
    };
  }

  return {
    provided: true,
    verdict: "CONSULTING_OR_SHELL",
    verdictTitle: "Non-Manufacturing / Consulting-Style Scope Flag",
    verdictColor: "rose",
    hasManufacturing,
    hasExportRights,
    hasTradingTerms,
    hasOutsourcedProcessing,
    hasConsultingOnlySignals,
    matchedManufacturing,
    matchedExport,
    matchedTrading,
    matchedOutsourced,
    matchedConsulting,
    caveat:
      "Neither physical manufacturing nor standard commodity trading terms were recognized. Verify carefully whether this entity is an unrelated shell or consulting front before sending funds.",
  };
}
