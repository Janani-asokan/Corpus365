import { NextResponse, type NextRequest } from "next/server";
import { googleSettings } from "@/server/integrations/settings";
import { googleAuthorizeUrl } from "@/server/auth/google";
import { COOKIE, config } from "@/lib/config";
import { safeNextPath } from "@/lib/validation";

/** Starts "Continue with Google": remembers state + PKCE verifier in a short cookie. */
export async function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "");
  const settings = await googleSettings();
  if (!settings) {
    const back = new URL("/login", config.appUrl);
    back.searchParams.set("error", "google_unavailable");
    return NextResponse.redirect(back);
  }
  const { url, pending } = googleAuthorizeUrl(settings);
  const response = NextResponse.redirect(url);
  response.cookies.set(COOKIE.oauth, JSON.stringify({ ...pending, next }), {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    path: "/auth/google",
    maxAge: 600,
  });
  return response;
}
