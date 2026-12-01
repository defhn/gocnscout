#!/usr/bin/env node
/**
 * Generates publication-grade visual PDF guides for GoCNScout DIY Kits (v5 Inter design system),
 * exports crisp .webp preview thumbnails for /templates, and packages private ZIP deliverables.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import sharp from "sharp";

const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

function resolveChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function loadLogoUri() {
  const p = path.resolve("public/logo-96.webp");
  return fs.existsSync(p) ? `data:image/webp;base64,${fs.readFileSync(p).toString("base64")}` : "";
}

function loadInterCss() {
  return [400, 500, 600, 700]
    .map((w) => {
      const p = path.resolve(`scripts/fonts/inter-latin-${w}-normal.woff2`);
      if (!fs.existsSync(p)) return "";
      const b64 = fs.readFileSync(p).toString("base64");
      return `@font-face { font-family:"Inter"; font-weight:${w}; font-style:normal; src:url("data:font/woff2;base64,${b64}") format("woff2"); }`;
    })
    .join("\n");
}

function baseCss(fontCss) {
  return `
    ${fontCss}
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 0;
      font-family: "Inter", "Microsoft YaHei UI", "Segoe UI", sans-serif;
      font-variant-numeric: lining-nums tabular-nums;
      color: #0F172A; background: #FFFFFF; font-size: 9.8pt; line-height: 1.6;
      -webkit-print-color-adjust: exact; print-color-adjust: exact;
    }
    .cover {
      width: 210mm; height: 297mm; position: relative; background: #0B1F3A; color: #FFFFFF;
      padding: 20mm 20mm 18mm 24mm; display: flex; flex-direction: column; justify-content: space-between;
      overflow: hidden; page-break-after: always;
    }
    .cover:last-child { page-break-after: auto; }
    .left-bar { position: absolute; left: 0; top: 0; bottom: 0; width: 4.5mm; background: #14B8A6; }
    .left-bar.red { background: #B91C1C; }
    .c-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.16); padding-bottom: 14px; }
    .c-brand { display: flex; align-items: center; gap: 10px; font-weight: 700; letter-spacing: 0.14em; font-size: 11.5pt; }
    .c-brand img { width: 24px; height: 24px; }
    .c-meta { font-size: 8pt; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #94A3B8; }
    .c-kicker { font-size: 9pt; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #5EEAD4; margin-bottom: 14px; }
    .c-h1 { font-size: 30pt; font-weight: 700; line-height: 1.15; letter-spacing: -0.025em; margin: 0 0 22px 0; max-width: 155mm; }
    .c-rule { width: 48px; height: 3px; background: #14B8A6; margin-bottom: 22px; }
    .c-desc { font-size: 10.5pt; color: #CBD5E1; max-width: 150mm; line-height: 1.65; margin: 0 0 28px 0; }
    .c-credit { border-top: 2px solid #14B8A6; border-bottom: 1px solid rgba(255,255,255,0.16); padding: 16px 0; max-width: 152mm; }
    .c-foot { border-top: 1px solid rgba(255,255,255,0.16); padding-top: 14px; display: grid; grid-template-columns: repeat(4,1fr); gap: 14px; }
    .cf-k { display: block; font-size: 8pt; font-weight: 600; text-transform: uppercase; color: #94A3B8; margin-bottom: 3px; }
    .cf-v { font-size: 9.2pt; font-weight: 600; color: #FFFFFF; }

    .page {
      width: 210mm; height: 297mm; padding: 15mm 18mm 14mm 18mm;
      display: flex; flex-direction: column; page-break-after: always; overflow: hidden;
    }
    .page:last-child { page-break-after: auto; }
    .p-head { display: flex; justify-content: space-between; border-bottom: 1px solid #E2E8F0; padding-bottom: 8px; margin-bottom: 20px; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.06em; color: #64748B; }
    .p-head strong { color: #0B1F3A; }
    .p-foot { margin-top: auto; border-top: 1px solid #E2E8F0; padding-top: 8px; display: flex; justify-content: space-between; font-size: 8pt; color: #64748B; }
    .eyebrow { font-size: 8.2pt; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #0D9488; margin-bottom: 5px; }
    .eyebrow.red { color: #B91C1C; }
    h2 { font-size: 17.5pt; font-weight: 700; letter-spacing: -0.02em; line-height: 1.25; margin: 0 0 10px 0; color: #0F172A; }
    .lead { font-size: 9.6pt; color: #475569; margin: 0 0 22px 0; }
    .panel { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 16px 18px; margin-bottom: 22px; }
    table { width: 100%; border-collapse: collapse; font-size: 8.8pt; line-height: 1.48; }
    th { text-align: left; font-size: 8pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; padding: 8px 10px; background: #F1F5F9; border-bottom: 1px solid #CBD5E1; }
    td { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; vertical-align: top; color: #1E293B; }
    .tag { display: inline-block; padding: 2px 7px; border-radius: 3px; font-size: 8pt; font-weight: 700; text-transform: uppercase; }
    .tag-ok { background: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; }
    .tag-red { background: #FEF2F2; color: #B91C1C; border: 1px solid #FECACA; }
    .tag-warn { background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A; }
    .note { border-left: 3px solid #0B1F3A; background: #F8FAFC; padding: 12px 15px; margin-top: 18px; font-size: 9pt; color: #1E293B; border-radius: 0 4px 4px 0; }
    .note.teal { border-left-color: #0D9488; background: #F0FDFA; }
    .note.red { border-left-color: #B91C1C; background: #FEF2F2; }
    .sec { font-size: 10.8pt; font-weight: 700; color: #0F172A; margin: 24px 0 10px 0; }
    .sec.first { margin-top: 0; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  `;
}

function svgChineseLicenseAnatomy() {
  return `
    <svg viewBox="0 0 640 380" width="100%" height="368" xmlns="http://www.w3.org/2000/svg">
      <!-- Outer License Frame (Synthetic Redacted Chinese Business License) -->
      <rect x="20" y="16" width="600" height="348" rx="6" fill="#FFFDF7" stroke="#B45309" stroke-width="2.5" />
      <rect x="30" y="26" width="580" height="328" rx="3" fill="none" stroke="#D97706" stroke-width="0.9" stroke-dasharray="4,2" />

      <!-- Title -->
      <text x="320" y="64" text-anchor="middle" font-size="22" font-weight="700" letter-spacing="8" fill="#92400E" font-family="Inter, Microsoft YaHei UI, sans-serif">营 业 执 照</text>
      <text x="320" y="82" text-anchor="middle" font-size="8.5" font-weight="600" letter-spacing="1.2" fill="#B45309" font-family="Inter, sans-serif">BUSINESS LICENSE (SYNTHETIC ANNOTATED SPECIMEN)</text>

      <!-- Field 01: USCC -->
      <rect x="48" y="96" width="250" height="32" rx="4" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.3" />
      <text x="56" y="110" font-size="8" font-weight="700" fill="#991B1B" font-family="Inter, Microsoft YaHei UI, sans-serif">统一社会信用代码 (18-Digit USCC)</text>
      <text x="56" y="123" font-size="10" font-weight="700" fill="#0F172A" font-family="Inter, sans-serif">91 330782 730337**5</text>
      <circle cx="42" cy="112" r="10" fill="#DC2626" /><text x="42" y="116" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">1</text>

      <!-- Left Column Fields -->
      <!-- Field 02: Name -->
      <rect x="48" y="142" width="265" height="30" rx="3" fill="#EFF6FF" stroke="#2563EB" stroke-width="1" />
      <text x="56" y="155" font-size="8.2" font-weight="700" fill="#1E40AF" font-family="Inter, Microsoft YaHei UI, sans-serif">名 称 (Legal Name): 浙江[样例]制造有限公司</text>
      <text x="56" y="167" font-size="7.5" fill="#475569" font-family="Inter, sans-serif">Must match Quote, PO, and Bank Beneficiary 100%</text>
      <circle cx="42" cy="157" r="10" fill="#2563EB" /><text x="42" y="161" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">2</text>

      <!-- Field 03: Type & Legal Rep -->
      <rect x="48" y="182" width="265" height="44" rx="3" fill="#F8FAFC" stroke="#64748B" stroke-width="1" />
      <text x="56" y="196" font-size="8.2" font-weight="700" fill="#0F172A" font-family="Inter, Microsoft YaHei UI, sans-serif">类 型 (Type): 有限责任公司 (LLC)</text>
      <text x="56" y="211" font-size="8.2" font-weight="700" fill="#0F172A" font-family="Inter, Microsoft YaHei UI, sans-serif">法定代表人 (Legal Rep): 张** (Mr. Zhang)</text>
      <text x="56" y="222" font-size="7.4" fill="#64748B" font-family="Inter, sans-serif">Only Legal Rep or stamped PoA binds major contracts</text>
      <circle cx="42" cy="204" r="10" fill="#0B1F3A" /><text x="42" y="208" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">3</text>

      <!-- Field 04: Business Scope -->
      <rect x="48" y="236" width="265" height="92" rx="3" fill="#ECFDF5" stroke="#059669" stroke-width="1.3" />
      <text x="56" y="250" font-size="8.2" font-weight="700" fill="#065F46" font-family="Inter, Microsoft YaHei UI, sans-serif">经营范围 (Business Scope — CRITICAL CHECK):</text>
      <text x="56" y="266" font-size="8" fill="#0F172A" font-family="Inter, Microsoft YaHei UI, sans-serif">一般项目：针织品<tspan font-weight="700" fill="#047857">生产、制造、加工</tspan>、销售；</text>
      <text x="56" y="280" font-size="8" fill="#0F172A" font-family="Inter, Microsoft YaHei UI, sans-serif"><tspan font-weight="700" fill="#047857">货物进出口</tspan>、技术进出口。</text>
      <text x="56" y="298" font-size="7.5" font-weight="600" fill="#047857" font-family="Inter, sans-serif">✓ Look for: 生产 / 制造 / 加工 (Manufacturing)</text>
      <text x="56" y="312" font-size="7.5" font-weight="600" fill="#B91C1C" font-family="Inter, sans-serif">✕ Only 贸易/销售/批发 = Trading Company!</text>
      <circle cx="42" cy="282" r="10" fill="#059669" /><text x="42" y="286" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">4</text>

      <!-- Right Column Fields -->
      <!-- Field 05: Registered Capital -->
      <rect x="336" y="142" width="256" height="44" rx="3" fill="#FFFBEB" stroke="#D97706" stroke-width="1.2" />
      <text x="345" y="156" font-size="8.2" font-weight="700" fill="#92400E" font-family="Inter, Microsoft YaHei UI, sans-serif">注册资本 (Registered Capital): 1000万元</text>
      <text x="345" y="170" font-size="7.5" fill="#78350F" font-family="Inter, sans-serif">CAUTION: License shows SUBSCRIBED capital only —</text>
      <text x="345" y="180" font-size="7.5" fill="#78350F" font-family="Inter, sans-serif">NOT paid-in cash! Check annual report via GSXT.</text>
      <circle cx="598" cy="164" r="10" fill="#D97706" /><text x="598" y="168" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">5</text>

      <!-- Field 06: Founded Date & Address -->
      <rect x="336" y="196" width="256" height="58" rx="3" fill="#F8FAFC" stroke="#64748B" stroke-width="1" />
      <text x="345" y="211" font-size="8.2" font-weight="700" fill="#0F172A" font-family="Inter, Microsoft YaHei UI, sans-serif">成立日期 (Founded): 2012年05月18日</text>
      <text x="345" y="226" font-size="8" fill="#0F172A" font-family="Inter, Microsoft YaHei UI, sans-serif">住 所 (Address): 浙江省义乌市**工业区88号</text>
      <text x="345" y="241" font-size="7.4" fill="#B91C1C" font-family="Inter, sans-serif">Red Flag: Room/Suite in office tower = Trader, not plant</text>
      <circle cx="598" cy="224" r="10" fill="#0B1F3A" /><text x="598" y="228" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">6</text>

      <!-- Field 07: Official Red Government Seal & Company Watermark -->
      <circle cx="536" cy="300" r="36" fill="rgba(220,38,38,0.08)" stroke="#DC2626" stroke-width="2" />
      <text x="536" y="295" text-anchor="middle" font-size="14" fill="#DC2626" font-family="Inter, sans-serif">★</text>
      <text x="536" y="311" text-anchor="middle" font-size="7.2" font-weight="700" fill="#DC2626" font-family="Inter, Microsoft YaHei UI, sans-serif">登记机关红章</text>
      <text x="536" y="323" text-anchor="middle" font-size="6.8" fill="#991B1B" font-family="Inter, sans-serif">AMR Official Seal</text>
      <circle cx="598" cy="300" r="10" fill="#DC2626" /><text x="598" y="304" text-anchor="middle" font-size="9" font-weight="700" fill="#FFF" font-family="Inter, sans-serif">7</text>

      <!-- QR Code box -->
      <rect x="342" y="268" width="136" height="58" rx="4" fill="#F1F5F9" stroke="#94A3B8" stroke-width="0.9" />
      <text x="410" y="287" text-anchor="middle" font-size="8" font-weight="700" fill="#0F172A" font-family="Inter, sans-serif">GSXT QR Code</text>
      <text x="410" y="301" text-anchor="middle" font-size="7.2" fill="#475569" font-family="Inter, sans-serif">Links to gsxt.gov.cn</text>
      <text x="410" y="314" text-anchor="middle" font-size="7" fill="#64748B" font-family="Inter, sans-serif">(Often geo-blocked abroad)</text>
    </svg>
  `;
}

function svgCompanyChopGuide() {
  return `
    <svg viewBox="0 0 640 205" width="100%" height="198" xmlns="http://www.w3.org/2000/svg">
      <!-- Valid Chop -->
      <rect x="10" y="10" width="298" height="184" rx="6" fill="#ECFDF5" stroke="#059669" stroke-width="1.5" />
      <text x="26" y="34" font-size="9.5" font-weight="700" fill="#065F46" font-family="Inter, sans-serif">✓ VALID: RED OFFICIAL COMPANY CHOP (公章)</text>
      <circle cx="90" cy="112" r="46" fill="none" stroke="#DC2626" stroke-width="2.5" />
      <text x="90" y="114" text-anchor="middle" font-size="22" fill="#DC2626" font-family="Inter, sans-serif">★</text>
      <text x="90" y="138" text-anchor="middle" font-size="8" font-weight="700" fill="#DC2626" font-family="Inter, Microsoft YaHei UI, sans-serif">全称环形排列</text>
      <text x="152" y="76" font-size="8.6" font-weight="700" fill="#0F172A" font-family="Inter, sans-serif">What to verify:</text>
      <text x="152" y="94" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• Circular red stamp (40-42mm)</text>
      <text x="152" y="110" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• 5-point star in the exact center</text>
      <text x="152" y="126" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• Full Chinese legal name around arc</text>
      <text x="152" y="142" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• 13-digit PSB security code at bottom</text>
      <text x="152" y="164" font-size="7.6" font-weight="700" fill="#047857" font-family="Inter, Microsoft YaHei UI, sans-serif">Also valid: Contract Chop (合同章)</text>

      <!-- Invalid / Weak -->
      <rect x="332" y="10" width="298" height="184" rx="6" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.5" />
      <text x="348" y="34" font-size="9.5" font-weight="700" fill="#991B1B" font-family="Inter, sans-serif">✕ REJECT: WEAK OR UNENFORCEABLE STAMPS</text>
      <rect x="352" y="76" width="96" height="54" rx="2" fill="none" stroke="#2563EB" stroke-width="2" stroke-dasharray="3,2" />
      <text x="400" y="99" text-anchor="middle" font-size="8" font-weight="700" fill="#1D4ED8" font-family="Inter, sans-serif">SALES DEPT</text>
      <text x="400" y="114" text-anchor="middle" font-size="7.5" fill="#1D4ED8" font-family="Inter, sans-serif">English Only</text>
      <text x="464" y="76" font-size="8.6" font-weight="700" fill="#0F172A" font-family="Inter, sans-serif">Never wire 30% deposit on:</text>
      <text x="464" y="94" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• Blue/black English-only oval stamp</text>
      <text x="464" y="110" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• Sales rep handwritten signature alone</text>
      <text x="464" y="126" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• Invoice Chop (发票专用章) on PO</text>
      <text x="464" y="142" font-size="8.2" fill="#334155" font-family="Inter, sans-serif">• Chop showing DIFFERENT entity name</text>
      <text x="464" y="164" font-size="8.2" font-weight="700" fill="#B91C1C" font-family="Inter, sans-serif">Ask for Mainland Red Company Chop!</text>
    </svg>
  `;
}

function buildKit2PdfHtml(logoUri, fontCss) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>${baseCss(fontCss)}</style></head><body>
    <section class="cover">
      <div class="left-bar"></div>
      <div class="c-top">
        <div class="c-brand">${logoUri ? `<img src="${logoUri}" />` : ""}GOCNSCOUT</div>
        <div class="c-meta">DIY SOURCING KIT · $29 TIER</div>
      </div>
      <div>
        <div class="c-kicker">China Supplier Self-Vetting &amp; Red-Flag Kit</div>
        <h1 class="c-h1">Chinese Business License Anatomy &amp; Field Guide</h1>
        <div class="c-rule"></div>
        <p class="c-desc">Read any Chinese Business License in 5 minutes without speaking Chinese. Spot trading companies posing as factories, verify 18-digit USCC codes, decode legal status, and know exactly where DIY checks end and official Chinese registry verification begins.</p>
        <div class="c-credit">
          <div style="font-size:8.2pt;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#5EEAD4;">100% Upgrade Credit Included (14 Days)</div>
          <div style="font-size:11.5pt;font-weight:700;margin-top:4px;">Credit your full $29 toward a $149 Identity Check or $249 Buyer Decision Review</div>
          <div style="font-size:9pt;color:#CBD5E1;margin-top:4px;">Pair this guide with 01-5-Supplier-Vetting-Scorecard.xlsx and 03-Live-Video-Audit-and-Document-Request-Scripts.docx.</div>
        </div>
      </div>
      <div class="c-foot">
        <div><span class="cf-k">Kit</span><span class="cf-v">Self-Vetting ($29)</span></div>
        <div><span class="cf-k">Format</span><span class="cf-v">Visual Field Guide</span></div>
        <div><span class="cf-k">Credit Window</span><span class="cf-v">14 Days · 100%</span></div>
        <div><span class="cf-k">Website</span><span class="cf-v">gocnscout.com</span></div>
      </div>
    </section>

    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · CHINESE BUSINESS LICENSE ANATOMY</span><span>KIT 2 · PAGE 02</span></div>
      <div class="eyebrow">Visual Cheat Sheet · 7 Mandatory Checkpoints</div>
      <h2>How to inspect a Chinese Business License (营业执照) field by field</h2>
      <p class="lead">Request a watermarked stamped copy ("For supplier onboarding verification only") and check all 7 numbered zones below before paying for samples.</p>
      <div class="panel" style="padding:14px;">${svgChineseLicenseAnatomy()}</div>
      <table>
        <thead><tr><th style="width:12%;">Zone</th><th style="width:28%;">Field Name</th><th style="width:60%;">What to Verify Immediately</th></tr></thead>
        <tbody>
          <tr><td><strong>#1</strong></td><td><strong>18-Digit USCC</strong></td><td>Starts with <code>91</code> (enterprise). Digits 3–8 = city/district code. Must be 18 chars.</td></tr>
          <tr><td><strong>#2 &amp; #3</strong></td><td><strong>Legal Name &amp; Rep</strong></td><td>Exact Chinese name must match your PO/PI. Only the Legal Rep (or stamped PoA) binds major deals.</td></tr>
          <tr><td><strong>#4</strong></td><td><strong>Business Scope</strong></td><td>Look for <strong>生产 / 制造 / 加工</strong> (manufacturing). Only 贸易/销售/批发 means trading company!</td></tr>
          <tr><td><strong>#5 &amp; #6</strong></td><td><strong>Capital &amp; Address</strong></td><td>License shows <em>subscribed</em> capital only (not paid-in). Office-suite address usually means trader.</td></tr>
        </tbody>
      </table>
      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · gocnscout.com</span><span>Page 02 of 05</span></div>
    </section>

    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · SCOPE VERBS &amp; STATUS DECODER</span><span>KIT 2 · PAGE 03</span></div>
      <div class="eyebrow">Ctrl+F Chinese Keyword Decoder</div>
      <h2>Manufacturing vs. trading verbs and Chinese legal status cheat sheet</h2>
      <p class="lead">Copy the supplier's Chinese text (via phone OCR/Google Lens) and match exact characters against these two tables.</p>
      <div class="sec first">1. Business Scope (经营范围) Keyword Decoder</div>
      <table>
        <thead><tr><th style="width:26%;">Chinese Characters</th><th style="width:24%;">English Meaning</th><th style="width:18%;">Signal</th><th style="width:32%;">Buyer Interpretation</th></tr></thead>
        <tbody>
          <tr><td><strong>生产 / 制造 / 加工 / 组装</strong></td><td>Produce / Manufacture / Process</td><td><span class="tag tag-ok">Factory</span></td><td>Licensed for physical production (still verify via live video!).</td></tr>
          <tr><td><strong>货物进出口 / 技术进出口</strong></td><td>Import &amp; Export of Goods</td><td><span class="tag tag-ok">Direct Export</span></td><td>Can export directly; if missing, must use an export agent.</td></tr>
          <tr><td><strong>贸易 / 销售 / 批发 / 供应链</strong></td><td>Trading / Sales / Wholesale</td><td><span class="tag tag-warn">Trader Only</span></td><td>If no manufacturing verbs appear, they are a middleman.</td></tr>
          <tr><td><strong>咨询 / 信息科技 / 电子商务</strong></td><td>Consulting / IT / E-commerce</td><td><span class="tag tag-red">Shell Alert</span></td><td>Office/e-commerce shell — NOT a physical factory.</td></tr>
        </tbody>
      </table>
      <div class="sec">2. Chinese Legal Registration Status (登记状态) Decoder</div>
      <table>
        <thead><tr><th style="width:24%;">Chinese Status</th><th style="width:22%;">English Meaning</th><th style="width:16%;">Action</th><th style="width:38%;">Risk Explanation</th></tr></thead>
        <tbody>
          <tr><td><strong>存续 / 在营 / 开业</strong></td><td>Active / Operating</td><td><span class="tag tag-ok">Check Deeper</span></td><td>Legally active — STILL check for active Simplified Deregistration Notices!</td></tr>
          <tr><td><strong>简易注销公告中</strong></td><td>Simplified Deregistration</td><td><span class="tag tag-red">PAUSE</span></td><td>20-day wind-down notice filed. Entity may cease to exist imminently.</td></tr>
          <tr><td><strong>经营异常</strong></td><td>Abnormal Operations</td><td><span class="tag tag-warn">Hold</span></td><td>Missed annual report or unreachable at registered address.</td></tr>
          <tr><td><strong>吊销 / 注销</strong></td><td>Revoked / Cancelled</td><td><span class="tag tag-red">DO NOT PAY</span></td><td>Revoked by regulator or legally dissolved — zero legal standing.</td></tr>
        </tbody>
      </table>
      <div class="note red"><strong>Why Surface Checks Miss Hidden Traps:</strong> A factory can display a valid license showing "存续 (Active)" and "生产制造 (Manufacturing)" while simultaneously carrying a Simplified Deregistration Notice, 0 insured employees, 40M+ RMB court enforcement, and revoked ISO certificates.</div>
      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · gocnscout.com</span><span>Page 03 of 05</span></div>
    </section>

    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · THREE-WAY MATCH &amp; PORTAL MAP</span><span>KIT 2 · PAGE 04</span></div>
      <div class="eyebrow">Where DIY Stops &amp; Official Registries Begin</div>
      <h2>Three-Way Entity Match &amp; Chinese Official Registry Portal Map</h2>
      <div class="sec first">The Mandatory "Three-Way Entity Match" Rule</div>
      <p class="lead" style="margin-bottom:14px;">Before wiring a single dollar, verify that all three documents name the <strong>exact same legal entity</strong>: (1) Chinese Business License, (2) Signed Proforma Invoice / PO, and (3) Bank Account Beneficiary. If the factory asks to wire USD to a Hong Kong or third-party export account, require a <strong>1-page stamped Payment Authorization Letter</strong> signed by the contracting mainland entity.</p>
      <div class="sec">Official Chinese Public Portals (What You Can vs. Cannot Access Abroad)</div>
      <table>
        <thead><tr><th style="width:24%;">Official Portal</th><th style="width:26%;">Records Held</th><th style="width:50%;">Practical Barrier for Overseas Buyers</th></tr></thead>
        <tbody>
          <tr><td><strong>GSXT</strong><br><code>gsxt.gov.cn</code></td><td>Registration, deregistration notices, annual reports, chattel mortgages</td><td>Unstable from overseas IPs; Chinese character CAPTCHAs; deep shareholder/paid-in data requires mainland ID/phone login.</td></tr>
          <tr><td><strong>QCC / Tianyancha</strong><br><code>qcc.com</code></td><td>Related-entity phone/email links, insured staff, equity freezes, shell networks</td><td>Strict overseas IP blocks; requires mainland Chinese mobile verification + paid VIP tier; pure Chinese legal terminology.</td></tr>
          <tr><td><strong>China Judgments</strong><br><code>wenshu.court.gov.cn</code></td><td>Civil lawsuits, bank loan defaults, labor arbitrations, court enforcements</td><td>Requires Chinese WeChat/Alipay login; legal filings only in Mandarin court jargon.</td></tr>
          <tr><td><strong>Customs / CNCA</strong><br><code>credit.customs.gov.cn</code></td><td>Exporter credit tier &amp; live domestic ISO 9001/14001/45001 revocation status</td><td>Chinese-only search; easy to miss revoked certificates unless checked by exact Chinese company name.</td></tr>
        </tbody>
      </table>
      <div class="note teal">
        <strong>Unlock Section B of Your Scorecard with 100% Credit ($29 Back):</strong> Don't waste days fighting Chinese CAPTCHAs. Within 14 days of purchasing this kit, apply your full <strong>$29 credit</strong> automatically at Stripe Checkout toward a silent GoCNScout <strong>$149 Supplier Identity Check (pay $120)</strong> or <strong>$249 Buyer Decision Review (pay $220)</strong> at <strong>gocnscout.com/pricing</strong> — delivered in plain English in 24–48 hours.
      </div>
      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · gocnscout.com</span><span>Page 04 of 05</span></div>
    </section>

    <section class="cover">
      <div class="left-bar"></div>
      <div class="c-top">
        <div class="c-brand">${logoUri ? `<img src="${logoUri}" />` : ""}GOCNSCOUT</div>
        <div class="c-meta">END OF FIELD GUIDE · $29 KIT</div>
      </div>
      <div>
        <div class="c-kicker">100% Buyer-Funded Independence</div>
        <h2 style="font-size:24pt;color:#FFFFFF;margin:0 0 18px 0;max-width:148mm;">Ready to verify Section B before wiring your 30% deposit?</h2>
        <div class="c-rule"></div>
        <p class="c-desc">Paste your 14-day promotion code at Stripe Checkout when ordering from <strong>gocnscout.com/pricing</strong> — your full $29 deducts automatically.</p>
        <div style="border-top:1px solid rgba(255,255,255,0.16);padding-top:16px;font-size:8.8pt;color:#94A3B8;max-width:152mm;">
          <strong>Scope &amp; Legal Notice:</strong> Educational DIY vetting kit only. Does not constitute legal advice. GoCNScout desk reviews do not include on-site factory visits, satellite audits, private bank-account checks, delivery of original license scans, or overseas lab certificate audits (CE/FCC/FDA/UL).
        </div>
      </div>
      <div class="c-foot">
        <div><span class="cf-k">Order Review</span><span class="cf-v">gocnscout.com/pricing</span></div>
        <div><span class="cf-k">WhatsApp Desk</span><span class="cf-v">+86 156 5890 1753</span></div>
        <div><span class="cf-k">Email</span><span class="cf-v">gerry@gocnscout.com</span></div>
        <div><span class="cf-k">Credit</span><span class="cf-v">100% ($29 · 14 Days)</span></div>
      </div>
    </section>
  </body></html>`;
}

function buildKit3PdfHtml(logoUri, fontCss) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>${baseCss(fontCss)}</style></head><body>
    <section class="cover">
      <div class="left-bar red"></div>
      <div class="c-top">
        <div class="c-brand">${logoUri ? `<img src="${logoUri}" />` : ""}GOCNSCOUT</div>
        <div class="c-meta">PRE-DEPOSIT DEFENSE PACK · $39 TIER</div>
      </div>
      <div>
        <div class="c-kicker" style="color:#FCA5A5;">Pre-Deposit Commercial Execution &amp; QC Defense</div>
        <h1 class="c-h1">12-Step Pre-Deposit Checklist &amp; Factory Pushback Playbook</h1>
        <div class="c-rule" style="background:#B91C1C;"></div>
        <p class="c-desc">Lock down specifications, company chops, golden samples, and payment authorization before wiring your 30% deposit—plus word-for-word bilingual counters for the 5 most common factory pressure tactics.</p>
        <div class="c-credit" style="border-top-color:#B91C1C;">
          <div style="font-size:8.2pt;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#FCA5A5;">100% Upgrade Credit Included (14 Days)</div>
          <div style="font-size:11.5pt;font-weight:700;margin-top:4px;">Credit your full $39 toward a $249 Buyer Decision Review (pay only $210)</div>
          <div style="font-size:9pt;color:#CBD5E1;margin-top:4px;">Always verify the legal entity behind the chop before wiring funds.</div>
        </div>
      </div>
      <div class="c-foot">
        <div><span class="cf-k">Kit</span><span class="cf-v">Pre-Deposit Pack ($39)</span></div>
        <div><span class="cf-k">Includes</span><span class="cf-v">4 Word + AQL Excel + PDF</span></div>
        <div><span class="cf-k">Credit Window</span><span class="cf-v">14 Days · 100%</span></div>
        <div><span class="cf-k">Website</span><span class="cf-v">gocnscout.com</span></div>
      </div>
    </section>

    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · 12-STEP PRE-DEPOSIT RELEASE CHECKLIST</span><span>KIT 3 · PAGE 02</span></div>
      <div class="eyebrow red">Gatekeeper Before Wiring 30% Deposit</div>
      <h2>12 mandatory checks before releasing your production deposit</h2>
      <p class="lead">Print or tick off every item below before authorizing any bank wire or Alibaba Trade Assurance deposit.</p>
      <table>
        <thead><tr><th style="width:8%;">#</th><th style="width:28%;">Checkpoint</th><th style="width:64%;">Pass Condition (Hold Deposit If Failed)</th></tr></thead>
        <tbody>
          <tr><td><strong>01</strong></td><td><strong>Exact Chinese Entity Name</strong></td><td>Contracting entity's full Chinese name &amp; 18-digit USCC match the watermarked Business License.</td></tr>
          <tr><td><strong>02</strong></td><td><strong>Deregistration &amp; Debt Check</strong></td><td>Verified entity has no active Simplified Deregistration Notice or major court enforcement.</td></tr>
          <tr><td><strong>03</strong></td><td><strong>Three-Way Entity Match</strong></td><td>License name = PO/PI Seller name = Bank Beneficiary (or stamped HK Payment Auth Letter issued).</td></tr>
          <tr><td><strong>04</strong></td><td><strong>Red Official Company Chop</strong></td><td>PO/PI bears the circular Red Company Chop (公章) or Contract Chop — NOT just a rep signature.</td></tr>
          <tr><td><strong>05</strong></td><td><strong>Quantifiable Spec Annex</strong></td><td>Dimensions, tolerances, GSM/weight, Pantone &amp; packaging attached as PDF to PO / Trade Assurance.</td></tr>
          <tr><td><strong>06</strong></td><td><strong>Golden Sample Sealed</strong></td><td>Two identical approved samples signed/dated (1 kept by Buyer, 1 by Factory QC).</td></tr>
          <tr><td><strong>07</strong></td><td><strong>AQL 2.5 / 4.0 Written In</strong></td><td>70% balance explicitly conditioned on passing pre-shipment QC (0 Critical / AQL 2.5 Major).</td></tr>
          <tr><td><strong>08</strong></td><td><strong>No Unauthorized Subcontracting</strong></td><td>Production facility address stated in writing; no outsourcing without written approval.</td></tr>
          <tr><td><strong>09</strong></td><td><strong>Tooling Ownership Clause</strong></td><td>If paying mold fees, written confirmation that mold belongs exclusively to Buyer with Asset ID.</td></tr>
          <tr><td><strong>10</strong></td><td><strong>PI Matches Platform Order</strong></td><td>Alibaba Trade Assurance terms/address match PI (reject "switch to Shenzhen EXW" tricks).</td></tr>
          <tr><td><strong>11</strong></td><td><strong>Callback on Bank Changes</strong></td><td>Any last-minute bank account change verified via live voice/video call on previously known phone.</td></tr>
          <tr><td><strong>12</strong></td><td><strong>70% Balance Held Until QC</strong></td><td>Never pay 100% upfront on a new factory; retain 70% leverage until inspection passes.</td></tr>
        </tbody>
      </table>
      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · gocnscout.com</span><span>Page 02 of 05</span></div>
    </section>

    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · COMPANY CHOP &amp; SIGN-OFF VERIFICATION</span><span>KIT 3 · PAGE 03</span></div>
      <div class="eyebrow red">Visual Chop Verification Guide</div>
      <h2>How to verify a valid Chinese Company Chop (公章) on your PO &amp; PI</h2>
      <p class="lead">In Chinese commercial practice, the Official Red Company Chop carries primary corporate binding weight — far more than an individual salesperson's handwritten English signature.</p>
      <div class="panel" style="padding:14px;">${svgCompanyChopGuide()}</div>
      <div class="sec first">Why Contracts Alone Cannot Save You from a Distressed Shell</div>
      <p style="font-size:9.2pt;color:#334155;margin:0 0 12px 0;">Even a perfectly stamped bilingual PO cannot recover a deposit if the legal entity behind the chop has already mortgaged all machinery (e.g., 83M RMB active chattel mortgages), carries active court enforcement orders (where incoming deposits risk judicial freeze), or is undergoing simplified deregistration.</p>
      <div class="note red"><strong>Golden Rule:</strong> Always verify the <em>entity behind the chop</em> BEFORE asking them to stamp your PO. Use your <strong>$39 full credit</strong> toward a GoCNScout <strong>$249 Buyer Decision Review (pay only $210)</strong> at <strong>gocnscout.com/pricing</strong> to audit litigation, chattel mortgages, insured headcount, and related shell companies in 24–48 hours.</div>
      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · gocnscout.com</span><span>Page 03 of 05</span></div>
    </section>

    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · 5 FACTORY PUSHBACK COUNTER-SCRIPTS</span><span>KIT 3 · PAGE 04</span></div>
      <div class="eyebrow">Copy-Paste Bilingual Negotiation Counters</div>
      <h2>Polite but firm responses to the 5 most common factory pressure tactics</h2>
      <table>
        <thead><tr><th style="width:24%;">Factory Pushback</th><th style="width:76%;">Copy-Paste Bilingual Counter (EN + 中文)</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>1. "We only issue a simple PI, no bilingual PO."</strong></td>
            <td><strong>EN:</strong> Our finance team requires our stamped PO and Annex 1 Spec Sheet attached before releasing any deposit. It protects both sides from misunderstandings.<br/><span style="color:#475569;"><strong>中文：</strong>我司财务规定付款前必须附上盖章版采购订单和规格附件，明确标准对双方都有保障，麻烦配合盖章。</span></td>
          </tr>
          <tr>
            <td><strong>2. "Change Alibaba order to Shenzhen EXW to save tax."</strong></td>
            <td><strong>EN:</strong> We cannot change our Alibaba order address to domestic EXW on a DDP/FOB shipment because it voids Trade Assurance protection. Please draft the order matching our PI.<br/><span style="color:#475569;"><strong>中文：</strong>我们无法将信保订单地址改为国内EXW，这会导致平台保障失效，请按正式PI的实际贸易条款和地址起草。</span></td>
          </tr>
          <tr>
            <td><strong>3. "Wire to our HK / personal account instead."</strong></td>
            <td><strong>EN:</strong> We never wire to personal accounts. For a Hong Kong corporate account, please have the contracting mainland company stamp our 1-page Payment Authorization Letter.<br/><span style="color:#475569;"><strong>中文：</strong>我们不接受个人账户收款。如使用香港公户，请由内地签约主体盖章签署1页《付款委托授权书》。</span></td>
          </tr>
          <tr>
            <td><strong>4. "No third-party inspection allowed."</strong></td>
            <td><strong>EN:</strong> Standard pre-shipment AQL inspection (SGS/TUV/QIMA) is mandatory for our company before releasing the 70% balance. Reputable factories welcome transparent QC.<br/><span style="color:#475569;"><strong>中文：</strong>出货前安排第三方AQL验货是我司支付70%尾款前的标准流程，正规工厂均支持透明验货。</span></td>
          </tr>
          <tr>
            <td><strong>5. "Pay 70% now; we'll credit defects next order."</strong></td>
            <td><strong>EN:</strong> Per our PO, defects exceeding AQL 2.5 must be reworked or deducted from this invoice before balance release. We cannot carry unresolved defects to future orders.<br/><span style="color:#475569;"><strong>中文：</strong>按订单约定，超出AQL 2.5的不良品须在本次尾款前返工或直接扣减本单货款，无法留待下批抵扣。</span></td>
          </tr>
        </tbody>
      </table>
      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · gocnscout.com</span><span>Page 04 of 05</span></div>
    </section>

    <section class="cover">
      <div class="left-bar red"></div>
      <div class="c-top">
        <div class="c-brand">${logoUri ? `<img src="${logoUri}" />` : ""}GOCNSCOUT</div>
        <div class="c-meta">END OF DEFENSE PLAYBOOK · $39 PACK</div>
      </div>
      <div>
        <div class="c-kicker" style="color:#FCA5A5;">Commercial Templates · Not Legal Advice</div>
        <h2 style="font-size:24pt;color:#FFFFFF;margin:0 0 18px 0;max-width:148mm;">Lock the terms — and verify the factory behind the stamp.</h2>
        <div class="c-rule" style="background:#B91C1C;"></div>
        <p class="c-desc">Redeem your <strong>100% $39 automatic upgrade credit</strong> within 14 days at Stripe Checkout toward a silent GoCNScout <strong>$149 Identity Check</strong> or <strong>$249 Buyer Decision Review</strong> at <strong>gocnscout.com/pricing</strong>.</p>
      </div>
      <div class="c-foot">
        <div><span class="cf-k">Order Review</span><span class="cf-v">gocnscout.com/pricing</span></div>
        <div><span class="cf-k">WhatsApp Desk</span><span class="cf-v">+86 156 5890 1753</span></div>
        <div><span class="cf-k">Email</span><span class="cf-v">gerry@gocnscout.com</span></div>
        <div><span class="cf-k">Credit</span><span class="cf-v">100% ($39 · 14 Days)</span></div>
      </div>
    </section>
  </body></html>`;
}

function buildRoadmapPdfHtml(logoUri, fontCss) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>${baseCss(fontCss)}</style></head><body>
    <section class="page">
      <div class="p-head"><span><strong>GOCNSCOUT</strong> · ALL-IN-ONE SOURCING &amp; VETTING VAULT ($49)</span><span>START HERE ROADMAP</span></div>
      <div class="eyebrow">Executive Workflow · First Quote to Safe Deposit</div>
      <h2>Your 4-Stage China Sourcing &amp; Pre-Deposit Defense Roadmap</h2>
      <p class="lead">Follow this exact sequence using the files inside your All-in-One Vault. Every dollar of your <strong>$49 Vault</strong> is 100% automatically credited toward a GoCNScout human verification within 14 days.</p>

      <div class="panel" style="border-left:4px solid #0B1F3A;">
        <div class="eyebrow" style="margin-bottom:2px;">Stage 1 · First Quote &amp; Multi-Factory Comparison (Kit 1)</div>
        <div style="font-weight:700;font-size:11pt;margin-bottom:6px;">Normalize EXW/FOB/DDP Quotes &amp; Calculate True Landed Cost</div>
        <p style="margin:0;font-size:9pt;color:#334155;">Send <strong>02-Bilingual-RFQ-and-Negotiation-Scripts.docx</strong> to 5–10 factories. Enter quotes into <strong>01-China-Landed-Cost-and-Quote-Matrix.xlsx</strong> to compare true unit margins, run tariff shock tests, and flag abnormally low quotes (&gt;20% below average).</p>
      </div>

      <div class="panel" style="border-left:4px solid #0D9488;">
        <div class="eyebrow" style="margin-bottom:2px;">Stage 2 · Pre-Sample Self-Vetting &amp; Fake-Factory Screening (Kit 2)</div>
        <div style="font-weight:700;font-size:11pt;margin-bottom:6px;">Audit Business License, Scope Verbs &amp; Live Factory Floor</div>
        <p style="margin:0;font-size:9pt;color:#334155;">Use <strong>02-Chinese-Business-License-Anatomy-Guide.pdf</strong> to verify manufacturing verbs (生产/制造) and 18-digit USCC. Run the 20-minute uncut video call from <strong>03-Live-Video-Audit-and-Document-Request-Scripts.docx</strong> and fill Section A of <strong>01-5-Supplier-Vetting-Scorecard.xlsx</strong>.</p>
      </div>

      <div class="panel" style="border-left:4px solid #B91C1C;">
        <div class="eyebrow red" style="margin-bottom:2px;">Stage 3 · Unlock Official Chinese Registry Records (100% $49 Credit)</div>
        <div style="font-weight:700;font-size:11pt;margin-bottom:6px;">Verify Deregistration, Court Debt, Mortgages &amp; Shell Affiliates</div>
        <p style="margin:0;font-size:9pt;color:#334155;">Before wiring a 30% deposit, redeem your <strong>$49 full credit</strong> at <strong>gocnscout.com/pricing</strong> toward a silent 24–48h <strong>$149 Identity Check (pay $100)</strong>, <strong>$249 Buyer Decision Review (pay $200)</strong>, or <strong>$499 3-Supplier Bundle (pay $450)</strong>.</p>
      </div>

      <div class="panel" style="border-left:4px solid #0B1F3A;">
        <div class="eyebrow" style="margin-bottom:2px;">Stage 4 · Lock Specs, Golden Sample, Chop &amp; Payment (Kit 3)</div>
        <div style="font-weight:700;font-size:11pt;margin-bottom:6px;">Execute Stamped Bilingual PO, AQL Spec Sheet &amp; Payment Auth Letter</div>
        <p style="margin:0;font-size:9pt;color:#334155;">Complete <strong>01-Bilingual-Master-PO-and-Safeguard-Docs.docx</strong> + <strong>02-Product-Spec-and-AQL-Inspection-Sheet.xlsx</strong>, verify the Red Company Chop using <strong>03-Pre-Deposit-12-Step-Defense-and-Pushback-Playbook.pdf</strong>, and hold your 70% balance until pre-shipment QC passes.</p>
      </div>

      <div class="p-foot"><span>GoCNScout Independent Buyer Intelligence · WhatsApp +86 156 5890 1753 · gerry@gocnscout.com</span><span>All-in-One Vault Roadmap</span></div>
    </section>
  </body></html>`;
}

function buildKit1PreviewHtml(fontCss) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>${baseCss(fontCss)}</style></head><body>
    <section class="page" style="justify-content:center;background:#F8FAFC;">
      <div class="eyebrow">Kit 1 Preview · Excel &amp; Google Sheets (.xlsx)</div>
      <h2>5-Supplier Landed Cost Matrix &amp; Multi-SKU Cost-Driver Allocator</h2>
      <p class="lead">Zero macros. Normalizes EXW, FOB, CIF &amp; DDP quotes, allocates freight strictly by CBM volume, stress-tests tariff shocks, and flags &gt;20% abnormally low quotes automatically.</p>
      <div class="panel" style="background:#FFFFFF;padding:18px;">
        <table>
          <thead><tr><th>Metric</th><th>Supplier A (FOB)</th><th>Supplier B (EXW)</th><th>Supplier C (DDP)</th></tr></thead>
          <tbody>
            <tr><td><strong>Quoted Unit Price</strong></td><td>$5.20</td><td>$4.10</td><td>$7.60</td></tr>
            <tr><td><strong>Freight + Customs + QC</strong></td><td>$1,880</td><td>$2,300</td><td>$290</td></tr>
            <tr><td><strong>Import Duty (25%)</strong></td><td>$1,300</td><td>$1,025</td><td>Included</td></tr>
            <tr style="background:#F0FDFA;"><td><strong>TRUE LANDED COST / UNIT</strong></td><td><strong>$8.63</strong></td><td><strong>$7.43</strong></td><td><strong>$8.09</strong></td></tr>
            <tr><td><strong>Net Margin (@ $29.99 Retail)</strong></td><td><strong>39.2%</strong></td><td><strong>43.2%</strong></td><td><strong>41.0%</strong></td></tr>
            <tr><td><strong>Low-Price Anomaly Alert</strong></td><td><span class="tag tag-ok">Normal</span></td><td><span class="tag tag-red">&gt;20% Below Avg</span></td><td><span class="tag tag-ok">Normal</span></td></tr>
          </tbody>
        </table>
      </div>
      <div class="note teal"><strong>Included in $19 Kit:</strong> 2-Tab Audit-Grade Excel/Google Sheets Workbook (5-Supplier Matrix + Multi-SKU CBM/Tariff Allocator) + Editable Bilingual RFQ &amp; 4 Negotiation Scripts (.docx) + 100% 14-day automatic upgrade credit.</div>
    </section>
  </body></html>`;
}

async function renderPdfAndPreview(browser, html, pdfPath, previewPageNum, previewOutPath) {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  if (pdfPath) {
    fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
    await page.pdf({ path: pdfPath, format: "A4", printBackground: true, margin: { top: "0", bottom: "0", left: "0", right: "0" } });
    console.log("PDF:", pdfPath);
  }
  if (previewOutPath) {
    fs.mkdirSync(path.dirname(previewOutPath), { recursive: true });
    const sheets = page.locator("section.cover, section.page");
    const png = await sheets.nth(previewPageNum - 1).screenshot({ type: "png" });
    await sharp(png).resize({ width: 920 }).webp({ quality: 86 }).toFile(previewOutPath);
    console.log("Preview:", previewOutPath);
  }
  await page.close();
}

function zipFolder(sourceItems, destZip) {
  fs.mkdirSync(path.dirname(destZip), { recursive: true });
  if (fs.existsSync(destZip)) fs.unlinkSync(destZip);
  const pyCode = [
    "import os, sys, zipfile",
    "dest = sys.argv[1]",
    "items = sys.argv[2:]",
    "with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:",
    "    for item in items:",
    "        mode, src, arc_prefix = item.split('|', 2)",
    "        if mode == 'file':",
    "            zf.write(src, arc_prefix or os.path.basename(src))",
    "        elif mode == 'dir_flat':",
    "            for fn in sorted(os.listdir(src)):",
    "                fp = os.path.join(src, fn)",
    "                if os.path.isfile(fp):",
    "                    zf.write(fp, fn)",
    "        elif mode == 'dir_nested':",
    "            for fn in sorted(os.listdir(src)):",
    "                fp = os.path.join(src, fn)",
    "                if os.path.isfile(fp):",
    "                    zf.write(fp, f'{arc_prefix}/{fn}')",
    "with zipfile.ZipFile(dest, 'r') as zf:",
    "    bad = zf.testzip()",
    "    if bad is not None:",
    "        raise SystemExit(f'Corrupt entry in {dest}: {bad}')",
    "    print(f'ZIP OK ({len(zf.namelist())} files, {os.path.getsize(dest)} bytes): {dest}')",
  ].join("\n");
  execFileSync("python", ["-c", pyCode, destZip, ...sourceItems], { stdio: "inherit" });
}

async function main() {
  const logoUri = loadLogoUri();
  const fontCss = loadInterCss();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChrome() });

  const staging = path.resolve("private/templates/staging");
  const kit1 = path.join(staging, "kit1-landed-cost-rfq");
  const kit2 = path.join(staging, "kit2-self-vetting");
  const kit3 = path.join(staging, "kit3-pre-deposit-pack");
  const roadmapPdf = path.join(staging, "00-Start-Here-Sourcing-Roadmap.pdf");

  try {
    await renderPdfAndPreview(
      browser,
      buildKit1PreviewHtml(fontCss),
      null,
      1,
      path.resolve("public/templates/previews/kit1-landed-cost.webp"),
    );
    await renderPdfAndPreview(
      browser,
      buildKit2PdfHtml(logoUri, fontCss),
      path.join(kit2, "02-Chinese-Business-License-Anatomy-Guide.pdf"),
      2,
      path.resolve("public/templates/previews/kit2-license-anatomy.webp"),
    );
    await renderPdfAndPreview(
      browser,
      buildKit3PdfHtml(logoUri, fontCss),
      path.join(kit3, "03-Pre-Deposit-12-Step-Defense-and-Pushback-Playbook.pdf"),
      3,
      path.resolve("public/templates/previews/kit3-chop-defense.webp"),
    );
    await renderPdfAndPreview(
      browser,
      buildRoadmapPdfHtml(logoUri, fontCss),
      roadmapPdf,
      1,
      path.resolve("public/templates/previews/bundle-roadmap.webp"),
    );
  } finally {
    await browser.close();
  }

  // Package 4 private ZIP deliverables via Python zipfile (cross-platform & integrity-checked)
  zipFolder([`dir_flat|${kit1}|`], path.resolve("private/templates/gocnscout-kit1-landed-cost-rfq.zip"));
  zipFolder([`dir_flat|${kit2}|`], path.resolve("private/templates/gocnscout-kit2-self-vetting-redflag.zip"));
  zipFolder([`dir_flat|${kit3}|`], path.resolve("private/templates/gocnscout-kit3-pre-deposit-defense.zip"));
  zipFolder(
    [
      `file|${roadmapPdf}|00-Start-Here-Sourcing-Roadmap.pdf`,
      `dir_nested|${kit1}|Kit1-Landed-Cost-RFQ`,
      `dir_nested|${kit2}|Kit2-Self-Vetting-RedFlag`,
      `dir_nested|${kit3}|Kit3-Pre-Deposit-Defense`,
    ],
    path.resolve("private/templates/gocnscout-all-in-one-vetting-vault.zip"),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
