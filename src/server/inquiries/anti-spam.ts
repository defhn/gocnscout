const MIN_HUMAN_FILL_MS = 2_500;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

const KNOWN_SPAM_PHRASES = [
  "roeddwn i eisiau gwybod eich pris",
  "wollte ihren preis wissen",
  "хотел узнать вашу цену",
  "je voulais connaitre votre prix",
  "je voulais connaître votre prix",
  "voglio sapere il tuo prezzo",
  "quero saber o seu preço",
  "chciałbym poznać cenę",
  "crypto recovery",
  "seo ranking guaranteed",
  "buy backlinks",
  "casino guest post",
];

// Matches XRumer/GSA-style generated bot names like "RobertGex", "MichaelKlm", "DavidQwe"
const BOT_CAMEL_SUFFIX_NAME = /^[A-Z][a-z]{2,15}[A-Z][a-z]{1,4}$/;

export function computeExpectedJsToken(ts: number): string {
  const checksum = ((ts % 99991) * 7 + 131) % 999983;
  return `gcs_v1_${checksum.toString(36)}`;
}

export interface InquirySpamInput {
  website?: string;
  fax_number?: string;
  _renderedAt?: string;
  _jsToken?: string;
  name: string;
  email: string;
  companyName?: string;
  message: string;
}

export function detectInquirySpam(
  input: InquirySpamInput,
  nowMs = Date.now(),
): { isSpam: boolean; reason?: string } {
  // 1. Honeypot fields
  if (input.website && input.website.trim() !== "") {
    return { isSpam: true, reason: "honeypot_website" };
  }
  if (input.fax_number && input.fax_number.trim() !== "") {
    return { isSpam: true, reason: "honeypot_fax" };
  }

  // 2. JS execution proof & human fill timing
  const renderedAt = Number(input._renderedAt || "");
  if (!Number.isFinite(renderedAt) || renderedAt <= 0) {
    return { isSpam: true, reason: "missing_js_timestamp" };
  }
  const expectedToken = computeExpectedJsToken(renderedAt);
  if ((input._jsToken || "").trim() !== expectedToken) {
    return { isSpam: true, reason: "invalid_js_token" };
  }
  const elapsed = nowMs - renderedAt;
  if (elapsed < MIN_HUMAN_FILL_MS) {
    return { isSpam: true, reason: "submitted_too_fast" };
  }
  if (elapsed > MAX_FORM_AGE_MS) {
    return { isSpam: true, reason: "stale_form_token" };
  }

  // 3. Known spam-bot patterns (e.g., RobertGex / RobertGex + Welsh price probe)
  const name = input.name.trim();
  const company = (input.companyName || "").trim();
  const msgLower = input.message.toLowerCase();

  for (const phrase of KNOWN_SPAM_PHRASES) {
    if (msgLower.includes(phrase)) {
      return { isSpam: true, reason: "known_spam_phrase" };
    }
  }

  if (company && name === company && BOT_CAMEL_SUFFIX_NAME.test(name)) {
    return { isSpam: true, reason: "bot_camel_name_company_match" };
  }

  // 4. Link-blast spam (> 4 URLs in a short message)
  const urlMatches = input.message.match(/https?:\/\/\S+/gi) || [];
  if (urlMatches.length >= 4) {
    return { isSpam: true, reason: "excessive_urls" };
  }

  return { isSpam: false };
}
