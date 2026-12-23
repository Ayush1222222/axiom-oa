import { NextRequest, NextResponse } from "next/server";

const BLOCKED_SCRAPERS = /scrapy|httrack|webcopier|wget|python-requests|go-http-client/i;

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method;
  const ua = req.headers.get("user-agent") || "";

  // Block known automated scrapers on protected API routes
  if (
    (pathname.startsWith("/api/questions") || pathname.startsWith("/api/mcqs")) &&
    BLOCKED_SCRAPERS.test(ua)
  ) {
    return NextResponse.json({ error: "Automated scraping is not permitted." }, { status: 403 });
  }

  // CSRF Origin verification on mutating API calls
  if (
    pathname.startsWith("/api/") &&
    ["POST", "PATCH", "PUT", "DELETE"].includes(method)
  ) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Invalid Origin header." }, { status: 403 });
      }
    }
  }

  const res = NextResponse.next();

  // Never cache auth or security endpoints
  if (pathname.startsWith("/api/auth") || pathname.startsWith("/api/security")) {
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.headers.set("Pragma", "no-cache");
  }

  return res;
}

export const config = {
  matcher: ["/api/:path*"],
};
