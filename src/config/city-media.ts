/**
 * 110 unique, Gemini-2.5-Flash-Vision-verified, WebP-compressed (960x540)
 * industrial cluster photos — 1 dedicated photo per active city on /cities
 * with 0 duplicates (verified via SHA-256 hash).
 */
export const VERIFIED_CITY_SLUGS = [
  "anqing",
  "baoding",
  "beijing",
  "binzhou",
  "cangzhou",
  "changchun",
  "changsha",
  "changzhou",
  "chaozhou",
  "chengdu",
  "chuzhou",
  "dalian",
  "dandong",
  "dezhou",
  "dongguan",
  "dongying",
  "foshan-guangdong",
  "fuyang",
  "fuzhou",
  "fuzhou-jiangxi",
  "ganzhou",
  "guangzhou",
  "guilin",
  "haikou",
  "handan",
  "hangzhou",
  "harbin",
  "hefei",
  "hengshui",
  "heze",
  "huai-an",
  "huizhou",
  "huzhou",
  "jiangmen",
  "jiaxing-zhejiang",
  "jieyang",
  "jinan",
  "jinhua",
  "jining",
  "jiujiang",
  "langfang",
  "lanzhou",
  "lianyungang",
  "liaocheng",
  "linyi",
  "lishui",
  "lu-an",
  "luoyang",
  "maoming",
  "meizhou",
  "municipal-district",
  "municipal-district-chongqing",
  "municipal-district-tianjin",
  "nanchang",
  "nanjing",
  "nanning",
  "nanping",
  "nantong",
  "ningbo",
  "ningde",
  "putian",
  "qingdao",
  "quanzhou",
  "quzhou",
  "rizhao",
  "shanghai",
  "shanghai-municipality",
  "shangqiu",
  "shangrao",
  "shantou",
  "shaoxing-zhejiang",
  "shenyang",
  "shenzhen",
  "shijiazhuang",
  "suqian",
  "suzhou",
  "suzhou-anhui",
  "tai-an",
  "taiyuan",
  "taizhou",
  "taizhou-jiangsu",
  "tangshan",
  "urumqi",
  "weifang",
  "weihai",
  "wenzhou",
  "wuhan",
  "wuhu",
  "wuxi",
  "xiamen",
  "xi-an",
  "xingtai",
  "xinxiang",
  "xuancheng",
  "xuzhou",
  "yancheng",
  "yangjiang",
  "yangzhou",
  "yantai",
  "yinchuan",
  "yulin",
  "zaozhuang",
  "zhangzhou",
  "zhanjiang",
  "zhaoqing",
  "zhengzhou",
  "zhenjiang",
  "zhongshan",
  "zhuhai",
  "zibo",
] as const;

const VERIFIED_CITY_SET = new Set<string>(VERIFIED_CITY_SLUGS);

const CITY_NAME_ALIASES: Record<string, string> = {
  foshan: "foshan-guangdong",
  jiaxing: "jiaxing-zhejiang",
  shaoxing: "shaoxing-zhejiang",
  xian: "xi-an",
  huaian: "huai-an",
  luan: "lu-an",
  taian: "tai-an",
  chongqing: "municipal-district-chongqing",
  tianjin: "municipal-district-tianjin",
};

function normalizeKey(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/\s+city$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Returns the unique, Gemini-verified WebP photo for a given Chinese manufacturing city.
 * Every one of the 110 active cities in the database has its own distinct image file.
 */
export function getCityClusterImage(slug?: string | null, cityName?: string | null): string {
  const candidates = [slug, cityName]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map(normalizeKey);

  for (const key of candidates) {
    if (VERIFIED_CITY_SET.has(key)) {
      return `/images/cities/${key}.webp`;
    }
    const alias = CITY_NAME_ALIASES[key];
    if (alias && VERIFIED_CITY_SET.has(alias)) {
      return `/images/cities/${alias}.webp`;
    }
  }

  // Deterministic fallback only for future cities not yet in VERIFIED_CITY_SLUGS
  const seed = candidates[0] || "shenzhen";
  const picked = VERIFIED_CITY_SLUGS[stableHash(seed) % VERIFIED_CITY_SLUGS.length];
  return `/images/cities/${picked}.webp`;
}
