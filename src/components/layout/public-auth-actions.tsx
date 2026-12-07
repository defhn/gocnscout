"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, MessageCircle } from "lucide-react";
import { WHATSAPP_URL } from "@/config/community";

export function PublicAuthActions() {
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    // Detect Clerk's non-HttpOnly client indicator cookie without requiring
    // ClerkProvider or server dynamic rendering on public SEO pages.
    if (typeof document !== "undefined") {
      setHasSession(/(?:^|;\s*)(?:__client_uat=[1-9]|__session=)/.test(document.cookie));
    }
  }, []);

  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-sm font-semibold !text-white shadow-sm transition-colors hover:bg-emerald-700"
      >
        <MessageCircle className="h-4 w-4" />
        WhatsApp Us
      </a>

      {hasSession ? (
        <Link
          href="/app"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Bookmark className="h-3.5 w-3.5 text-teal-600" />
          Account
        </Link>
      ) : (
        <Link
          href="/sign-in"
          className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Sign In
        </Link>
      )}
    </div>
  );
}
