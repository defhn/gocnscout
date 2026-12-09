import { env } from "@/lib/env";

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

export function getPostHogApiHost(): string {
  const configured = env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/$/, "");
  }
  return DEFAULT_POSTHOG_HOST;
}

/**
 * Reliable server-side PostHog event capture for revenue, Stripe webhooks,
 * admin approvals, and lead submissions (unaffected by browser ad-blockers).
 */
export async function captureServerEvent(input: {
  distinctId: string;
  event: string;
  properties?: Record<string, string | number | boolean | null | undefined>;
}) {
  const apiKey = env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!apiKey || apiKey.includes("placeholder") || !input.distinctId) {
    return;
  }

  const host = getPostHogApiHost();
  try {
    await fetch(`${host}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        event: input.event,
        distinct_id: input.distinctId,
        properties: {
          $lib: "gocnscout-server",
          ...input.properties,
        },
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (err) {
    console.warn("[posthog] server capture skipped:", err instanceof Error ? err.message : err);
  }
}
