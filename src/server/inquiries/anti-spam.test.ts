import { describe, expect, it } from "vitest";
import { computeExpectedJsToken, detectInquirySpam } from "./anti-spam";

describe("detectInquirySpam", () => {
  const now = 1_760_000_010_000;
  const validTs = now - 8_000; // 8 seconds ago
  const validToken = computeExpectedJsToken(validTs);

  it("allows a legitimate buyer inquiry with valid JS proof and normal timing", () => {
    const res = detectInquirySpam(
      {
        _renderedAt: String(validTs),
        _jsToken: validToken,
        name: "Alex Mercer",
        email: "alex@mercerbrand.com",
        companyName: "Mercer Outdoor Gear",
        message: "Please check Zhejiang ABC Knitting Co., Ltd. before we wire a $12,000 deposit.",
      },
      now,
    );
    expect(res.isSpam).toBe(false);
  });

  it("blocks raw HTTP bot missing JS proof", () => {
    const res = detectInquirySpam(
      {
        name: "RobertGex",
        email: "cwarthak@gmail.com",
        companyName: "RobertGex",
        message: "Hi, roeddwn i eisiau gwybod eich pris.",
      },
      now,
    );
    expect(res.isSpam).toBe(true);
    expect(res.reason).toBe("missing_js_timestamp");
  });

  it("blocks RobertGex / Welsh price-probe spam even if JS runs", () => {
    const res = detectInquirySpam(
      {
        _renderedAt: String(validTs),
        _jsToken: validToken,
        name: "RobertGex",
        email: "cwarthak@gmail.com",
        companyName: "RobertGex",
        message: "Hi, roeddwn i eisiau gwybod eich pris.",
      },
      now,
    );
    expect(res.isSpam).toBe(true);
  });

  it("blocks instant submissions under 2.5 seconds", () => {
    const fastTs = now - 500;
    const res = detectInquirySpam(
      {
        _renderedAt: String(fastTs),
        _jsToken: computeExpectedJsToken(fastTs),
        name: "Fast Bot",
        email: "fast@example.com",
        message: "Hello please check price",
      },
      now,
    );
    expect(res.isSpam).toBe(true);
    expect(res.reason).toBe("submitted_too_fast");
  });

  it("blocks honeypot hits", () => {
    const res = detectInquirySpam(
      {
        _renderedAt: String(validTs),
        _jsToken: validToken,
        fax_number: "123456",
        name: "Bot",
        email: "bot@example.com",
        message: "Hello",
      },
      now,
    );
    expect(res.isSpam).toBe(true);
    expect(res.reason).toBe("honeypot_fax");
  });
});
