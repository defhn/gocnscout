#!/usr/bin/env node
/**
 * GoCNScout Daily Reddit Sourcing Opportunity Radar
 * - Fetches recent post titles from 8 high-intent cross-border sourcing subreddits
 *   (Free Reddit JSON/RSS first; optional Apify fallback if APIFY_API_TOKEN is set).
 * - Uses Gemini 2.5 Flash on titles only (~$0.008/run) to score & pick Top 5-8 posts
 *   with Chinese pain-point summary + non-spammy English reply draft.
 * - Pushes the daily briefing to Feishu group "GoCNScout Reddit 商机雷达" via lark-cli.
 *
 * Usage:
 *   node scripts/reddit-gocnscout-radar.mjs
 *   node scripts/reddit-gocnscout-radar.mjs --hours 72 --max 6
 *   node scripts/reddit-gocnscout-radar.mjs --dry-run
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

try {
  const dotenv = (await import("dotenv")).default;
  dotenv.config({ path: path.resolve(".env.local") });
  dotenv.config({ path: path.resolve(".env") });
  if (!process.env.SERPER_API_KEY) {
    dotenv.config({ path: path.resolve("../tiktokvideo/.env.local") });
  }
} catch {
  // Running in CI / GitHub Actions with env vars injected directly (zero npm deps needed)
}

const SUBREDDITS = [
  "Alibaba",
  "importing",
  "FulfillmentByAmazon",
  "AmazonSeller",
  "ecommerce",
  "shopify",
  "smallbusiness",
  "Entrepreneur",
];

const DEFAULT_CHAT_ID = process.env.GOCNSCOUT_RADAR_CHAT_ID || "oc_40df3b131b15cdda2721e8f1b1c40dee";
const SEEN_FILE = path.resolve("tmp/reddit-radar-seen.json");
const GEMINI_MODEL = process.env.REDDIT_RADAR_GEMINI_MODEL || "gemini-2.5-flash";

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { hours: 48, max: 6, dryRun: false, ignoreSeen: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--hours" && args[i + 1]) out.hours = Number(args[++i]) || 48;
    if (args[i] === "--max" && args[i + 1]) out.max = Number(args[++i]) || 6;
    if (args[i] === "--dry-run") out.dryRun = true;
    if (args[i] === "--ignore-seen") out.ignoreSeen = true;
  }
  return out;
}

function loadSeenIds() {
  try {
    if (!fs.existsSync(SEEN_FILE)) return new Set();
    const arr = JSON.parse(fs.readFileSync(SEEN_FILE, "utf8"));
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveSeenIds(set) {
  fs.mkdirSync(path.dirname(SEEN_FILE), { recursive: true });
  const recent = Array.from(set).slice(-1000);
  fs.writeFileSync(SEEN_FILE, JSON.stringify(recent, null, 2), "utf8");
}

function decodeXmlEntities(str) {
  return str
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

async function fetchSubredditFree(sub) {
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) GoCNScoutRadar/1.0";
  // 1. Try Reddit public JSON
  try {
    const res = await fetch(`https://www.reddit.com/r/${sub}/new.json?limit=25`, {
      headers: { "User-Agent": ua, Accept: "application/json" },
    });
    if (res.ok) {
      const json = await res.json();
      const children = json?.data?.children || [];
      return children.map((c) => {
        const d = c.data;
        return {
          id: `t3_${d.id}`,
          subreddit: sub,
          title: String(d.title || "").trim(),
          url: `https://www.reddit.com${d.permalink}`,
          createdUtc: Number(d.created_utc || 0),
          numComments: Number(d.num_comments || 0),
        };
      });
    }
  } catch {
    // fallback to RSS below
  }

  // 2. Fallback: Reddit public Atom RSS
  try {
    const res = await fetch(`https://www.reddit.com/r/${sub}/new/.rss`, {
      headers: { "User-Agent": ua, Accept: "application/atom+xml,application/xml,text/xml" },
    });
    if (res.ok) {
      const xml = await res.text();
      const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
      return entries.map((m) => {
        const block = m[1];
        const id = (block.match(/<id>(.*?)<\/id>/)?.[1] || "").trim();
        const title = decodeXmlEntities((block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "").trim());
        const url = (block.match(/<link href="([^"]+)"/)?.[1] || "").trim();
        const updated = (block.match(/<updated>(.*?)<\/updated>/)?.[1] || "").trim();
        const createdUtc = updated ? Math.floor(new Date(updated).getTime() / 1000) : Math.floor(Date.now() / 1000);
        return { id, subreddit: sub, title, url, createdUtc, numComments: null };
      });
    }
  } catch {
    // ignore
  }

  return [];
}

async function fetchViaSerper(hours) {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) return [];
  const tbs = hours <= 24 ? "qdr:d" : "qdr:w";
  const queries = [
    "site:reddit.com/r/Alibaba",
    "site:reddit.com/r/importing",
    "site:reddit.com/r/FulfillmentByAmazon supplier",
    "site:reddit.com/r/AmazonSeller supplier",
    "site:reddit.com/r/ecommerce supplier",
    "site:reddit.com/r/shopify supplier",
    "site:reddit.com/r/smallbusiness manufacturer",
    "site:reddit.com/r/Entrepreneur manufacturer",
  ];

  const byUrl = new Map();
  await Promise.all(
    queries.map(async (q) => {
      try {
        const res = await fetch("https://google.serper.dev/search", {
          method: "POST",
          headers: {
            "X-API-KEY": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ q, tbs, num: 10 }),
        });
        if (!res.ok) return;
        const json = await res.json();
        for (const item of json.organic || []) {
          const link = String(item.link || "");
          const m = link.match(/reddit\.com\/r\/([^/]+)\/comments\/([a-z0-9]+)/i);
          if (!m) continue;
          const sub = m[1];
          const postId = `t3_${m[2]}`;
          const cleanTitle = String(item.title || "")
            .replace(/\s*:\s*r\/\w+\s*$/i, "")
            .replace(/\s*-\s*Reddit\s*$/i, "")
            .trim();
          if (!cleanTitle || byUrl.has(postId)) continue;
          byUrl.set(postId, {
            id: postId,
            subreddit: sub,
            title: cleanTitle,
            url: link,
            createdUtc: Math.floor(Date.now() / 1000),
            numComments: null,
            dateLabel: item.date || "",
          });
        }
      } catch {
        // ignore single query error
      }
    }),
  );
  return Array.from(byUrl.values());
}

async function fetchViaApifyFallback(subreddits) {
  const token = process.env.APIFY_API_TOKEN || process.env.APIFY_TOKEN;
  if (!token) return [];
  const startUrls = subreddits.map((s) => ({ url: `https://www.reddit.com/r/${s}/new/` }));
  const res = await fetch(
    `https://api.apify.com/v2/acts/trudax~reddit-scraper-lite/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startUrls,
        maxItems: 160,
        maxPostCount: 20,
        maxComments: 0,
        skipComments: true,
        sort: "new",
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`Apify request failed: HTTP ${res.status}`);
  }
  const items = await res.json();
  return (Array.isArray(items) ? items : [])
    .filter((i) => i.title && i.url)
    .map((i) => ({
      id: String(i.id || i.url),
      subreddit: String(i.communityName || i.parsedCommunityName || "reddit").replace(/^r\//, ""),
      title: String(i.title).trim(),
      url: String(i.url),
      createdUtc: i.createdAt ? Math.floor(new Date(i.createdAt).getTime() / 1000) : Math.floor(Date.now() / 1000),
      numComments: typeof i.numberOfComments === "number" ? i.numberOfComments : null,
    }));
}

async function analyzeTitlesWithGemini(posts, maxPick) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in .env.local");
  }

  const compactList = posts.map((p, idx) => ({
    idx: idx + 1,
    sub: p.subreddit,
    comments: p.numComments,
    title: p.title,
  }));

  const prompt = `You are a growth & sourcing analyst for GoCNScout (gocnscout.com), which helps overseas buyers (Amazon FBA, Shopify brands, small importers) vet Chinese suppliers before paying sample fees or 30% deposits.

GoCNScout's offers:
- Kit 1 ($19): Landed Cost Calculator & Bilingual RFQ Kit (EXW/FOB/DDP comparison, CBM freight allocation, tariff shock, RFQ scripts)
- Kit 2 ($29): Self-Vetting & Fake-Factory Red-Flag Kit (Chinese Business License anatomy, 5-supplier scorecard, 20-min live video audit SOP)
- Kit 3 ($39): Pre-Deposit Bilingual PO, AQL 2.5/4.0 Spec Lock & 1-Page HK Payment Auth Pack
- All-in-One Vault ($49): All 3 kits + 14-day 100% credit toward human verification
- Human Verification ($149 Identity Check / $249 Buyer Decision Review): Silent 24-48h desk audit of official Chinese public records (deregistration, court enforcements, chattel mortgages, insured staff, related shells).

Task:
Review the following ${compactList.length} recent Reddit post TITLES ONLY and select the top ${maxPick} highest-value posts where replying with genuine, non-spammy China sourcing expertise could naturally attract a paying GoCNScout buyer.

STRICT FILTERING RULES:
- Prioritize posts about: verifying Chinese suppliers / Alibaba factories, trading company vs factory, 30% deposit / HK bank account payment risks, Chinese business licenses, RFQ / landed cost / tariff comparison, sample-to-mass-production quality drops, PO / AQL inspection, or sourcing from China for the first time.
- REJECT generic dropshipping ads, Shopify theme/SEO questions, pure US domestic business questions, or off-topic posts.
- If fewer than ${maxPick} posts are truly relevant, return fewer (even 0). Quality over quantity!
- NEVER mention "Canton Fair" or exhibition session numbers in any draft.
- Each reply_draft_en must be 3-4 concise, genuinely helpful sentences of practical advice (NO hard-selling, NO raw spam links; end with a soft optional offer like "Happy to share the bilingual checklist/script we use if helpful").

Return valid JSON matching this exact schema:
{
  "picks": [
    {
      "idx": 1,
      "intent_score": 9,
      "pain_point_zh": "一句话中文概括买家痛点",
      "recommended_offer": "Kit 2 自查工具包 ($29) 或 $149/$249 人工尽调",
      "reply_draft_en": "Helpful non-spammy English reply draft..."
    }
  ]
}

Here are the Reddit post titles:
${JSON.stringify(compactList)}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  const usage = data?.usageMetadata || {};
  const parsed = JSON.parse(rawText);
  const picks = (Array.isArray(parsed.picks) ? parsed.picks : [])
    .map((item) => {
      const post = posts[(Number(item.idx) || 0) - 1];
      if (!post) return null;
      return {
        ...post,
        intentScore: Number(item.intent_score || 0),
        painPointZh: String(item.pain_point_zh || ""),
        recommendedOffer: String(item.recommended_offer || ""),
        replyDraftEn: String(item.reply_draft_en || ""),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.intentScore - a.intentScore);

  return { picks, usage };
}

function buildFeishuMarkdown({ picks, totalScanned, sourceMode, usage }) {
  const nowStr = new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false });
  const inTok = usage?.promptTokenCount || 0;
  const outTok = usage?.candidatesTokenCount || 0;
  const estCostUsd = ((inTok / 1_000_000) * 0.3 + (outTok / 1_000_000) * 2.5).toFixed(4);

  const lines = [
    `**📡 GoCNScout Reddit 高意向商机雷达**`,
    `时间：${nowStr} | 扫描：${totalScanned} 条新帖（${sourceMode}） | 命中：**${picks.length} 条** | Gemini 成本：约 $${estCostUsd}`,
    `---`,
  ];

  if (picks.length === 0) {
    lines.push("过去窗口内暂无高意向中国采购/验厂求助帖，明天继续自动巡检。");
    return lines.join("\n");
  }

  picks.forEach((p, idx) => {
    const cmt = p.numComments !== null ? `${p.numComments} 评` : "新帖";
    lines.push(
      `**${idx + 1}. [r/${p.subreddit}]（意向 ${p.intentScore}/10 · ${cmt}）**`,
      `标题：[${p.title}](${p.url})`,
      `痛点：${p.painPointZh}`,
      `匹配产品：${p.recommendedOffer}`,
      `英文回复参考：_${p.replyDraftEn}_`,
      ``,
    );
  });

  lines.push(`---`, `提示：点标题直达原帖；先给干货再软引导，切勿直接硬甩链接。`);
  return lines.join("\n");
}

async function sendToFeishu(chatId, markdown) {
  // 1. Direct Feishu OpenAPI (ideal for GitHub Actions — zero CLI dependency)
  const appId = process.env.FEISHU_APP_ID;
  const appSecret = process.env.FEISHU_APP_SECRET;
  if (appId && appSecret) {
    const tokenRes = await fetch("https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
    });
    const tokenJson = await tokenRes.json();
    if (tokenJson.code !== 0 || !tokenJson.tenant_access_token) {
      throw new Error(`Feishu token error: ${JSON.stringify(tokenJson)}`);
    }

    const cardContent = {
      config: { wide_screen_mode: true },
      header: {
        title: { tag: "plain_text", content: "📡 GoCNScout Reddit 高意向商机雷达" },
        template: "turquoise",
      },
      elements: [{ tag: "markdown", content: markdown }],
    };

    const msgRes = await fetch("https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=chat_id", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenJson.tenant_access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        receive_id: chatId,
        msg_type: "interactive",
        content: JSON.stringify(cardContent),
      }),
    });
    const msgJson = await msgRes.json();
    if (msgJson.code !== 0) {
      throw new Error(`Feishu OpenAPI send failed: ${JSON.stringify(msgJson)}`);
    }
    return JSON.stringify(msgJson);
  }

  // 2. Optional Custom Group Webhook
  const webhookUrl = process.env.FEISHU_WEBHOOK_URL;
  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        msg_type: "interactive",
        card: {
          config: { wide_screen_mode: true },
          header: {
            title: { tag: "plain_text", content: "📡 GoCNScout Reddit 高意向商机雷达" },
            template: "turquoise",
          },
          elements: [{ tag: "markdown", content: markdown }],
        },
      }),
    });
    return await res.text();
  }

  // 3. Local fallback via lark-cli
  if (process.platform === "win32") {
    return execFileSync(
      "powershell",
      ["-NoProfile", "-Command", "& lark-cli im +messages-send --chat-id $env:LARK_CHAT_ID --markdown $env:LARK_MD --as bot"],
      {
        encoding: "utf8",
        env: { ...process.env, LARK_CHAT_ID: chatId, LARK_MD: markdown },
      },
    );
  }
  return execFileSync(
    "lark-cli",
    ["im", "+messages-send", "--chat-id", chatId, "--markdown", markdown, "--as", "bot"],
    { encoding: "utf8" },
  );
}

async function main() {
  const opts = parseArgs();
  const seen = opts.ignoreSeen ? new Set() : loadSeenIds();
  const cutoffSec = Math.floor(Date.now() / 1000) - opts.hours * 3600;

  let allPosts = [];
  let sourceMode = "免费 Reddit 公开源";

  const results = await Promise.all(SUBREDDITS.map((s) => fetchSubredditFree(s)));
  allPosts = results.flat();

  if (allPosts.length === 0 && process.env.SERPER_API_KEY) {
    console.log("Free Reddit endpoints blocked (403); using Serper Google Search (Reddit index)...");
    allPosts = await fetchViaSerper(opts.hours);
    sourceMode = "Serper Reddit 索引";
  }

  if (allPosts.length === 0 && (process.env.APIFY_API_TOKEN || process.env.APIFY_TOKEN)) {
    console.log("Trying Apify fallback...");
    allPosts = await fetchViaApifyFallback(SUBREDDITS);
    sourceMode = "Apify Fallback";
  }

  const freshPosts = allPosts.filter((p) => p.title && p.url && p.createdUtc >= cutoffSec && !seen.has(p.id));
  console.log(`Fetched ${allPosts.length} total posts; ${freshPosts.length} fresh unseen posts in last ${opts.hours}h.`);

  if (freshPosts.length === 0) {
    console.log("No fresh posts to analyze.");
    return;
  }

  // Cap to 200 most recent titles to keep Gemini cost ultra-low
  const candidates = freshPosts.sort((a, b) => b.createdUtc - a.createdUtc).slice(0, 200);
  const { picks, usage } = await analyzeTitlesWithGemini(candidates, opts.max);
  const markdown = buildFeishuMarkdown({
    picks,
    totalScanned: candidates.length,
    sourceMode,
    usage,
  });

  console.log("\n===== FEISHU BRIEFING PREVIEW =====\n");
  console.log(markdown);
  console.log("\n===================================\n");

  if (!opts.dryRun) {
    const resp = await sendToFeishu(DEFAULT_CHAT_ID, markdown);
    console.log("Feishu push OK:", resp.trim().slice(0, 200));
    picks.forEach((p) => seen.add(p.id));
    saveSeenIds(seen);
  }
}

main().catch((err) => {
  console.error("Radar failed:", err);
  process.exit(1);
});
