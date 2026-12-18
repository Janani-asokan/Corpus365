import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { googleSettings } from "@/server/integrations/settings";
import { exchangeGoogleCode, type OAuthState } from "@/server/auth/google";
import { createSession } from "@/server/auth/session";
import { HOME_FOR_ROLE } from "@/server/auth/guards";
import { readReferralCode } from "@/server/referral";
import { findApprovedPartnerByCode } from "@/server/services/partner.service";
import { signInWithGoogle } from "@/server/services/user.service";
import { COOKIE, config } from "@/lib/config";
import { safeNextPath } from "@/lib/validation";

function fail(reason: string) {
  const url = new URL("/login", config.appUrl);
  url.searchParams.set("error", reason);
  const response = NextResponse.redirect(url);
  response.cookies.delete({ name: COOKIE.oauth, path: "/auth/google" });
  return response;
}

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (params.get("error")) return fail("google_cancelled");

  let pending: (OAuthState & { next?: string }) | null = null;
  try {
    pending = JSON.parse(request.cookies.get(COOKIE.oauth)?.value ?? "null");
  } catch {
    pending = null;
  }
  const code = params.get("code");
  const state = params.get("state");
  if (!pending || !code || !state || !same(state, pending.state)) return fail("google_state");

  const settings = await googleSettings();
  if (!settings) return fail("google_unavailable");

  try {
    const profile = await exchangeGoogleCode(settings, code, pending.verifier);
    const referral = await readReferralCode();
    const partner = referral ? await findApprovedPartnerByCode(referral) : null;
    const { user, created } = await signInWithGoogle(profile, partner?.userId ?? null);
    await createSession(user.id, "google");
    const destination = created ? "/account?welcome=1" : safeNextPath(pending.next, HOME_FOR_ROLE[user.role]);
    const response = NextResponse.redirect(new URL(destination, config.appUrl));
    response.cookies.delete({ name: COOKIE.oauth, path: "/auth/google" });
    return response;
  } catch (error) {
    console.error("[google] sign-in failed", error);
    return fail("google_failed");
  }
}
