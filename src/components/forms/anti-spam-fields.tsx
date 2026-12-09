"use client";

import { useEffect, useState } from "react";

function computeJsToken(ts: number): string {
  const checksum = ((ts % 99991) * 7 + 131) % 999983;
  return `gcs_v1_${checksum.toString(36)}`;
}

/**
 * Invisible anti-spam fields for all /api/inquiries forms:
 * - Two honeypot fields (website, fax_number)
 * - Client-only mount timestamp (_renderedAt) & lightweight JS execution proof (_jsToken)
 * Zero friction for real human buyers; blocks raw HTTP/XRumer/GSA spam bots.
 */
export function AntiSpamFields() {
  const [renderedAt, setRenderedAt] = useState("");
  const [jsToken, setJsToken] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = Date.now();
      setRenderedAt(String(now));
      setJsToken(computeJsToken(now));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <input type="hidden" name="_renderedAt" value={renderedAt} readOnly />
      <input type="hidden" name="_jsToken" value={jsToken} readOnly />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <label>
          Fax Number
          <input type="text" name="fax_number" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
    </>
  );
}
