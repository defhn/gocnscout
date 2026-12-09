/**
 * 108 unique, Gemini-verified, WebP-compressed (960x540) industry photos:
 * - 12 core taxonomy categories on /industries
 * - 96 active database industry directories (supplierCount >= 10)
 * Zero duplicates among industry photos or city photos (SHA-256 verified).
 */
export const VERIFIED_INDUSTRY_SLUGS = [
  "agricultural-machinery-indoor",
  "agricultural-machinery-outdoor",
  "artistic-ceramics",
  "auto-parts",
  "auto-parts-accessories",
  "baby-children-products",
  "baby-maternal-products",
  "baby-maternity-products",
  "bags-luggage",
  "bathroom-equipment",
  "bathroom-products",
  "bicycle",
  "bicycles",
  "building-and-decoration-materials",
  "building-decorative-materials",
  "carpets-tapestries",
  "children-s-clothing",
  "children-s-wear",
  "clocks-watches",
  "clothing-accessories",
  "clothing-accessories-parts",
  "clothing-accessories-trimmings",
  "construction-machinery-indoor",
  "construction-machinery-outdoor",
  "consumer-electronics-and-information-products",
  "consumer-electronics-information-products",
  "consumer-electronics-smart-gadgets",
  "daily-ceramics",
  "daily-use-ceramics",
  "electronic-and-electrical-products",
  "electronic-consumer-goods-and-information-products",
  "electronic-consumer-products-and-information-products",
  "engineering-machinery-indoor",
  "engineering-machinery-outdoor",
  "festival-supplies",
  "festive-products",
  "festive-supplies",
  "food",
  "footwear",
  "fur-leather-down-and-products",
  "furniture",
  "furniture-interior-decor",
  "garden-products",
  "garden-supplies",
  "garment-accessories-trimmings",
  "general-machinery-and-mechanical-basic-parts",
  "gifts-premiums",
  "glass-crafts",
  "hardware",
  "hardware-power-tools-fasteners",
  "home-appliances",
  "home-appliances-kitchenware",
  "home-decor",
  "home-decorations",
  "home-products",
  "home-supplies",
  "home-textiles",
  "household-appliances",
  "household-items",
  "industrial-automation-and-intelligent-manufacturing",
  "industrial-automation-intelligent-manufacturing",
  "integrated-housing-and-courtyard-facilities",
  "integrated-housing-and-courtyard-facilities-zone",
  "kitchen-tableware",
  "lighting-led-products",
  "lighting-products",
  "luggage-bags",
  "machinery-industrial-parts",
  "medical-and-health-products-and-medical-devices",
  "medical-equipment-supplies",
  "men-s-and-women-s-clothing",
  "men-s-women-s-clothing",
  "motorcycle",
  "motorcycles",
  "new-energy",
  "new-energy-pv-solar",
  "new-energy-vehicles-and-smart-mobility",
  "new-materials-and-chemical-products",
  "office-stationery",
  "office-supplies",
  "personal-care-appliances",
  "pet-supplies",
  "pharmaceuticals-and-medical-devices",
  "pharmaceuticals-health-products-and-medical-devices",
  "pharmaceuticals-medical-devices",
  "pharmaceuticals-medical-devices-and-health-products",
  "pharmaceuticals-medical-devices-and-healthcare-products",
  "pharmaceuticals-medical-devices-healthcare",
  "pharmaceuticals-medical-devices-healthcare-products",
  "power-and-electrical-equipment",
  "power-electrical-equipment",
  "processing-machinery-and-equipment",
  "shoes",
  "sports-and-leisure-products",
  "sports-and-outdoor-recreation",
  "sports-and-tourism-leisure-products",
  "sports-and-travel-leisure-products",
  "sportswear-casual-wear",
  "textile-raw-materials-and-fabrics",
  "textile-raw-materials-fabrics",
  "textiles-garments-fashion-apparel",
  "tools",
  "toys",
  "toys-hobbies-baby-products",
  "underwear",
  "vehicles",
  "watches-glasses",
  "woven-and-rattan-iron-crafts",
] as const;

const VERIFIED_INDUSTRY_SET = new Set<string>(VERIFIED_INDUSTRY_SLUGS);

function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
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
 * Returns the unique, Gemini-verified WebP photo for an industry category.
 */
export function getIndustryClusterImage(slug?: string | null, industryName?: string | null): string {
  const candidates = [slug, industryName]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map(normalizeSlug);

  for (const key of candidates) {
    if (VERIFIED_INDUSTRY_SET.has(key)) {
      return `/images/industries/${key}.webp`;
    }
  }

  // Semantic fallback for tail synonym slugs (< 10 manufacturers)
  const combined = `${slug || ""} ${industryName || ""}`.toLowerCase();
  if (/wicker|woven|rattan|iron/.test(combined)) return "/images/industries/woven-and-rattan-iron-crafts.webp";
  if (/clock|watch|glass|eyewear/.test(combined)) return "/images/industries/watches-glasses.webp";
  if (/pharma|medical|health/.test(combined)) return "/images/industries/pharmaceuticals-and-medical-devices.webp";
  if (/baby|matern|child|kid/.test(combined)) return "/images/industries/baby-children-products.webp";
  if (/garment|apparel|clothing|wear|fashion|textile|fur|leather/.test(combined)) {
    return "/images/industries/clothing-accessories-trimmings.webp";
  }
  if (/sport|outdoor|leisure|tourism|travel/.test(combined)) return "/images/industries/sports-and-outdoor-recreation.webp";
  if (/machinery|power|electric/.test(combined)) return "/images/industries/processing-machinery-and-equipment.webp";
  if (/kitchen|tableware/.test(combined)) return "/images/industries/kitchen-tableware.webp";
  if (/garden|courtyard|housing/.test(combined)) return "/images/industries/garden-products.webp";
  if (/bag|luggage|case/.test(combined)) return "/images/industries/bags-luggage.webp";
  if (/pet/.test(combined)) return "/images/industries/pet-supplies.webp";

  const seed = candidates[0] || "hardware";
  const picked = VERIFIED_INDUSTRY_SLUGS[stableHash(seed) % VERIFIED_INDUSTRY_SLUGS.length];
  return `/images/industries/${picked}.webp`;
}
