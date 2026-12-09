"use client";

import posthog from "posthog-js";

export type PostHogEventProps = Record<string, string | number | boolean | null | undefined>;

export function isPostHogReady(): boolean {
  return typeof window !== "undefined" && Boolean(posthog.__loaded);
}

export function trackEvent(event: string, properties?: PostHogEventProps) {
  if (!isPostHogReady()) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // Analytics must never interrupt user flows
  }
}

export function identifyPostHogUser(
  distinctId: string,
  properties?: PostHogEventProps,
) {
  if (!isPostHogReady() || !distinctId) return;
  try {
    posthog.identify(distinctId, properties);
  } catch {
    // Ignore
  }
}

export function resetPostHogUser() {
  if (!isPostHogReady()) return;
  try {
    posthog.reset();
  } catch {
    // Ignore
  }
}

export function isFeatureFlagEnabled(flagKey: string, defaultValue = false): boolean {
  if (!isPostHogReady()) return defaultValue;
  try {
    const val = posthog.isFeatureEnabled(flagKey);
    return typeof val === "boolean" ? val : defaultValue;
  } catch {
    return defaultValue;
  }
}
