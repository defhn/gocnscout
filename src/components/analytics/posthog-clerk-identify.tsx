"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { identifyPostHogUser, resetPostHogUser } from "@/lib/analytics/posthog";

/**
 * Identifies authenticated Clerk users in PostHog and resets on sign-out.
 * Mounted inside ClerkProviderBoundary so public SEO pages never load Clerk.
 */
export function PostHogClerkIdentify() {
  const { isLoaded, isSignedIn, user } = useUser();
  const lastIdentifiedId = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && user) {
      if (lastIdentifiedId.current !== user.id) {
        identifyPostHogUser(user.id, {
          email: user.primaryEmailAddress?.emailAddress || undefined,
          name: user.fullName || user.firstName || undefined,
        });
        lastIdentifiedId.current = user.id;
      }
    } else if (lastIdentifiedId.current) {
      resetPostHogUser();
      lastIdentifiedId.current = null;
    }
  }, [isLoaded, isSignedIn, user]);

  return null;
}
