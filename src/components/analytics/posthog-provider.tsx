"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() || "";
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com";

function resolveUiHost(apiHost: string): string {
  if (apiHost.includes("eu.i.posthog.com") || apiHost.includes("eu.posthog.com")) {
    return "https://eu.posthog.com";
  }
  return "https://us.posthog.com";
}

function PostHogPageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!POSTHOG_KEY || !pathname || !posthog.__loaded) return;
    const query = searchParams?.toString();
    const url = `${window.location.origin}${pathname}${query ? `?${query}` : ""}`;
    posthog.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!POSTHOG_KEY || POSTHOG_KEY.includes("placeholder") || posthog.__loaded) {
      return;
    }

    posthog.init(POSTHOG_KEY, {
      api_host: "/ingest",
      ui_host: resolveUiHost(POSTHOG_HOST),
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: true,
      enable_heatmaps: true,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "[data-ph-no-capture]",
      },
      loaded: (ph) => {
        if (process.env.NODE_ENV === "development") {
          ph.debug(false);
        }
      },
    });
  }, []);

  if (!POSTHOG_KEY || POSTHOG_KEY.includes("placeholder")) {
    return <>{children}</>;
  }

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageViewTracker />
      </Suspense>
      {children}
    </PHProvider>
  );
}
