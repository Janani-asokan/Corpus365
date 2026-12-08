import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, config as appConfig, isHrHost } from "@/lib/config";

const PROTECTED_PREFIXES = ["/account", "/partner", "/developer", "/admin", "/settings", "/checkout", "/invoices", "/support-hub"];

/** On hr.<domain> these are served as-is; everything else maps into /hr. */
const HR_PASSTHROUGH = ["/hr", "/_next", "/auth/sso", "/api", "/media", "/images", "/favicon", "/robots.txt", "/sitemap.xml", "/icon", "/apple-icon"];
/** Main-site pages that may be linked from HR; send them to the main host. */
const MAIN_SITE = ["/login", "/signup", "/settings", "/marketplace", "/help", "/support-hub", "/verify-email", "/legal", "/contact"];

const under = (pathname: string, prefixes: string[]) => prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`) || (p.includes(".") && pathname === p));

/**
 * - hr.<domain>: Corpus365 HR. `/` → `/hr`, `/home` → `/hr/home`, `/hr/...` as is.
 * - Everywhere: a fast, optimistic gate that bounces visitors without a session
 *   cookie to sign-in. Real authorisation (valid session, correct role) is
 *   enforced on the server in layouts, pages and actions.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isHrHost(request.headers.get("host"))) {
    if (under(pathname, MAIN_SITE)) return NextResponse.redirect(`${appConfig.appUrl}${pathname}${search}`);
    if (under(pathname, HR_PASSTHROUGH)) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/hr" : `/hr${pathname}`;
    return NextResponse.rewrite(url);
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !request.cookies.has(COOKIE.session)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health).*)"],
};
