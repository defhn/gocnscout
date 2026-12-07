import { SignUp } from "@clerk/nextjs";
import { ClerkProviderBoundary } from "@/components/auth/clerk-provider-boundary";
import { getClerkPublishableKey } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  if (!getClerkPublishableKey()) {
    return (
      <section className="container-page py-16">
        <h1 className="text-3xl font-semibold text-slate-950">Sign up</h1>
        <p className="mt-3 text-sm text-slate-600">Authentication is not configured yet. Add Clerk environment variables to enable account creation.</p>
      </section>
    );
  }

  return (
    <ClerkProviderBoundary>
      <section className="container-page flex min-h-[70vh] items-center justify-center py-12">
        <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
      </section>
    </ClerkProviderBoundary>
  );
}
