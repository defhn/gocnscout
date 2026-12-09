import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getClerkPublishableKey, getRuntimeEnv } from "@/lib/env";

const isProtectedRoute = createRouteMatcher(["/app(.*)", "/admin(.*)", "/api/admin(.*)", "/api/exports(.*)"]);

// Only routes that need Clerk server auth/session run clerkMiddleware;
// public SEO routes stay completely free of Clerk headers so Next.js/CDN can cache them.
const isClerkRoute = createRouteMatcher([
  "/app(.*)",
  "/admin(.*)",
  "/dashboard",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/supplier-check(.*)",
  "/api(.*)",
]);

const DISALLOWED_BOTS_RE =
  /GPTBot|ChatGPT-User|ClaudeBot|anthropic-ai|PerplexityBot|Bytespider|AhrefsBot|SemrushBot|MJ12bot|DotBot|Google-Extended|Scrapy|python-requests/i;
const SEARCH_ENGINE_BOTS_RE = /Googlebot|Bingbot|Slurp|YandexBot|Baiduspider/i;

function redirectToCanonicalHost(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host || !host.startsWith("www.")) return null;

  const url = new URL(req.nextUrl.pathname + req.nextUrl.search, "https://gocnscout.com");
  return NextResponse.redirect(url, 301);
}

function blockDisallowedBots(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  if (!ua) return null;

  const pathname = req.nextUrl.pathname;
  if (DISALLOWED_BOTS_RE.test(ua) && pathname !== "/robots.txt") {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // Enforce robots.ts rules for search crawlers hitting disallowed paths or filtered /database queries
  if (SEARCH_ENGINE_BOTS_RE.test(ua)) {
    if (pathname.startsWith("/suppliers/") || (pathname === "/database" && req.nextUrl.search.length > 1)) {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }

  return null;
}

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const canonicalRedirect = redirectToCanonicalHost(req);
  if (canonicalRedirect) return canonicalRedirect;

  const botResponse = blockDisallowedBots(req);
  if (botResponse) return botResponse;

  if (!isClerkRoute(req)) {
    return NextResponse.next();
  }

  const publishableKey = getClerkPublishableKey();
  const secretKey = getRuntimeEnv("CLERK_SECRET_KEY");

  if (publishableKey && secretKey) {
    const clerkHandler = clerkMiddleware(
      async (auth, request) => {
        if (isProtectedRoute(request)) {
          await auth.protect();
        }
      },
      { publishableKey, secretKey },
    );
    return clerkHandler(req, event);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next|ingest|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
