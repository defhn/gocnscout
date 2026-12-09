import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { SUPPLIER_PRIVACY_POLICY_VERSION } from "@/config/supplier-listing";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/server/auth";
import { generateManageToken } from "@/server/listings/repository";

export async function POST() {
  try {
    const { user } = await requireAdminUser();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    const demoPayloads = [
      {
        key: "demo-ningbo-cosmetics",
        companyNameCn: "宁波金蒂化妆品有限公司（示例）",
        companyNameEn: "Ningbo Jind Color Cosmetics Co., Ltd.",
        uscc: "91330206MA2H7K8X1E",
        officialWebsiteUrl: "https://www.jindcosmetics.com/",
        websiteDomain: "jindcosmetics.com",
        registeredAddressEn: "No. 88 Mingzhou West Road, Beilun District, Ningbo, Zhejiang, China",
        province: "Zhejiang",
        city: "Ningbo",
        industryName: "Beauty & Personal Care",
        companyTypeEn: "Direct Manufacturer / Factory",
        companySizeEn: "101-300 Employees",
        foundedYear: 2014,
        registeredCapital: "15,000,000 RMB",
        tradeModes: ["OEM", "ODM", "OBM / Private Label"],
        mainProductsText:
          "OEM and ODM color cosmetics manufacturing including velvet matte lipsticks, multi-shade eyeshadow palettes, liquid lip gloss, setting powders, and vegan clean-beauty formulations for EU/US private label brands.",
        productKeywordsEn: [
          "OEM Lipstick",
          "Private Label Cosmetics",
          "Eyeshadow Palette Manufacturer",
          "Vegan Color Cosmetics",
          "ISO 22716 Cosmetics Factory",
        ],
        companyBioEn:
          "Ningbo Jind Color Cosmetics operates an 18,000 sqm ISO 22716 and GMPC-certified manufacturing facility in Beilun, Ningbo, located 25 minutes from Ningbo-Zhoushan Port. Our plant runs 12 automated filling and pressing lines with a dedicated 100,000-class cleanroom, in-house microbiology lab, and 18 formulation chemists supporting EU CPNP and US FDA MoCRA compliance dossiers.\n\nWe support turnkey private label launches from custom shade matching and cruelty-free raw material sourcing to sustainable aluminum and PCR packaging.",
        exportMarkets: ["North America", "Western Europe", "United Kingdom", "Australia & New Zealand"],
        certifications: ["ISO 22716", "GMPC", "BSCI", "FDA Registered", "Cruelty-Free Vegan"],
        logoUrl: "/demo-listings/logo-jind.svg",
        factoryImagesJson: [
          {
            url: "/demo-listings/cosmetics-factory.jpg",
            caption: "100,000-Class ISO 22716 Cleanroom Automated Lipstick Filling & Capping Line (Ningbo)",
          },
        ] as unknown as Prisma.InputJsonValue,
        featuredProductsJson: [
          {
            name: "Velvet Matte Vegan Lipstick (Custom Aluminum Tube)",
            imageUrl: "/demo-listings/cosmetics-lipstick.jpg",
            moq: "3,000 pcs / shade",
            leadTime: "25-30 days",
            summary:
              "High-pigment plant-wax matte formula with magnetic or brushed aluminum tube customization; EU/US heavy-metal & stability tested.",
          },
          {
            name: "12-Shade Neutral Matte & Shimmer Eyeshadow Palette",
            imageUrl: "/demo-listings/cosmetics-palette.jpg",
            moq: "2,000 sets",
            leadTime: "30 days",
            summary:
              "Talc-free pressed pigment palette with custom embossed pans, FSC paperboard mirror case, and full CPNP/PIF documentation.",
          },
        ] as unknown as Prisma.InputJsonValue,
        // Demo 1: Explicitly opts IN to displaying public corporate business contact
        publicContactLabel: "JIND Export OEM Desk",
        publicContactRole: "Overseas Private Label Team",
        publicSalesEmail: "sales@jindcosmetics.com",
        publicPhone: "+86-574-8688-0001",
        publicWhatsapp: "+86-138-0574-0001",
        contactDisplayConsent: true,
        contactConsentAt: now,
      },
      {
        key: "demo-shenzhen-electronics",
        companyNameCn: "深圳诺瓦精密电子有限公司（示例）",
        companyNameEn: "Shenzhen NovaVolt Precision Electronics Co., Ltd.",
        uscc: "91440300MA5G9P4L27",
        officialWebsiteUrl: "https://www.novavolt-power.com/",
        websiteDomain: "novavolt-power.com",
        registeredAddressEn: "Building B3, Songgang Intelligent Manufacturing Park, Bao'an District, Shenzhen, Guangdong, China",
        province: "Guangdong",
        city: "Shenzhen",
        industryName: "Consumer Electronics",
        companyTypeEn: "Direct Manufacturer / Factory",
        companySizeEn: "301-1000 Employees",
        foundedYear: 2016,
        registeredCapital: "30,000,000 RMB",
        tradeModes: ["OEM", "ODM", "Contract Manufacturing"],
        mainProductsText:
          "High-density GaN USB-C PD fast chargers (30W-240W), Qi2 magnetic wireless power banks, desktop GaN charging stations, and custom UL/CE-certified power adapters for global consumer electronics brands.",
        productKeywordsEn: [
          "100W GaN Charger OEM",
          "Qi2 Magnetic Power Bank",
          "USB-C PD Fast Charger Factory",
          "UL Certified Power Adapter",
          "Shenzhen SMT Electronics Manufacturer",
        ],
        companyBioEn:
          "Shenzhen NovaVolt Precision Electronics specializes in high-efficiency Gallium Nitride (GaN) power electronics and Qi2 magnetic charging hardware in Bao'an District, Shenzhen. Our 24,000 sqm ISO 9001 facility integrates 8 high-speed Yamaha SMT lines, automated ultrasonic welding, 100% 4-hour high-temperature burn-in aging racks, and an in-house EMI/EMC pre-compliance lab.\n\nAll flagship models carry UL/ETL, FCC, CE, UKCA, PSE, and RoHS certifications with full UN38.3 air/sea battery safety reports for Amazon FBA and retail channel buyers.",
        exportMarkets: ["North America", "Western Europe", "Japan & South Korea", "United Kingdom"],
        certifications: ["ISO 9001", "UL / ETL", "CE", "FCC", "RoHS", "Qi2 Certified", "UN38.3"],
        logoUrl: "/demo-listings/logo-novavolt.svg",
        factoryImagesJson: [
          {
            url: "/demo-listings/electronics-factory.jpg",
            caption: "Automated High-Speed SMT PCB Assembly & Optical Inspection Line (Bao'an, Shenzhen)",
          },
        ] as unknown as Prisma.InputJsonValue,
        featuredProductsJson: [
          {
            name: "100W 3-Port GaN USB-C PD 3.1 Fast Charger",
            imageUrl: "/demo-listings/electronics-charger.jpg",
            moq: "500 pcs",
            leadTime: "18-22 days",
            summary:
              "Compact GaN III architecture with foldable US/EU/UK interchangeable plugs, PPS fast charging, and active thermal monitoring.",
          },
          {
            name: "10,000mAh Qi2 15W Aluminum Magnetic Power Bank",
            imageUrl: "/demo-listings/electronics-powerbank.jpg",
            moq: "1,000 pcs",
            leadTime: "20-25 days",
            summary:
              "CNC anodized aluminum housing, N52 magnetic alignment, 30W bidirectional USB-C PD, and full UN38.3 / MSDS shipping documentation.",
          },
        ] as unknown as Prisma.InputJsonValue,
        // Demo 2: Chooses NOT to publish personal/direct contact info (Official Website only)
        publicContactLabel: null,
        publicContactRole: null,
        publicSalesEmail: null,
        publicPhone: null,
        publicWhatsapp: null,
        contactDisplayConsent: false,
        contactConsentAt: null,
      },
    ];

    const created = [];
    for (const demo of demoPayloads) {
      const { rawToken, tokenHash } = generateManageToken();
      const order = await prisma.supplierListingOrder.create({
        data: {
          tier: "VERIFIED_PROFILE",
          status: "SUBMITTED",
          amountUsdCents: 9900,
          currency: "usd",
          billingInterval: "YEAR",
          billingName: `${user.name || "Admin"} (Demo Submission)`,
          billingEmail: user.email,
          paidAt: now,
          expiresAt,
          submittedAt: now,
          companyNameCn: demo.companyNameCn,
          companyNameEn: demo.companyNameEn,
          uscc: demo.uscc,
          usccChecksumValid: true,
          officialWebsiteUrl: demo.officialWebsiteUrl,
          websiteDomain: demo.websiteDomain,
          registeredAddressEn: demo.registeredAddressEn,
          province: demo.province,
          city: demo.city,
          industryName: demo.industryName,
          companyTypeEn: demo.companyTypeEn,
          companySizeEn: demo.companySizeEn,
          foundedYear: demo.foundedYear,
          registeredCapital: demo.registeredCapital,
          tradeModes: demo.tradeModes,
          mainProductsText: demo.mainProductsText,
          productKeywordsEn: demo.productKeywordsEn,
          companyBioEn: demo.companyBioEn,
          exportMarkets: demo.exportMarkets,
          certifications: demo.certifications,
          logoUrl: demo.logoUrl,
          factoryImagesJson: demo.factoryImagesJson,
          featuredProductsJson: demo.featuredProductsJson,
          publicContactLabel: demo.publicContactLabel,
          publicContactRole: demo.publicContactRole,
          publicSalesEmail: demo.publicSalesEmail,
          publicPhone: demo.publicPhone,
          publicWhatsapp: demo.publicWhatsapp,
          companyAuthConfirmed: true,
          privacyPolicyAccepted: true,
          privacyPolicyVersion: SUPPLIER_PRIVACY_POLICY_VERSION,
          contactDisplayConsent: demo.contactDisplayConsent,
          contactConsentAt: demo.contactConsentAt,
          manageTokenHash: tokenHash,
          reviewNotes: `完整示例数据（${demo.contactDisplayConsent ? "含授权公开联系方式" : "选择不公开联系方式、仅展示官网"}）— 可直接点击审核通过上线预览前端完整页面`,
        },
        select: { id: true, companyNameEn: true, status: true },
      });

      created.push({
        ...order,
        onboardingPath: `/get-listed/onboarding?token=${encodeURIComponent(rawToken)}`,
        managePath: `/get-listed/manage?token=${encodeURIComponent(rawToken)}`,
      });
    }

    return NextResponse.json({ ok: true, created }, { status: 201 });
  } catch (error) {
    console.error("[admin/listings/seed-demo] failed:", error);
    return NextResponse.json({ error: "注入示例数据失败，请确认管理员权限及数据库已同步" }, { status: 500 });
  }
}
