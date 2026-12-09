import { ClerkProvider } from "@clerk/nextjs";
import { PostHogClerkIdentify } from "@/components/analytics/posthog-clerk-identify";
import { getClerkPublishableKey } from "@/lib/env";

/**
 * Mounts ClerkProvider strictly around authenticated/auth routes so public
 * SEO routes can remain statically cacheable via Next.js Full Route Cache & ISR.
 */
export function ClerkProviderBoundary({ children }: { children: React.ReactNode }) {
  const publishableKey = getClerkPublishableKey();
  if (!publishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <PostHogClerkIdentify />
      {children}
    </ClerkProvider>
  );
}
