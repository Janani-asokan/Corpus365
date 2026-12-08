import "server-only";
import { createHash } from "node:crypto";
import { config } from "@/lib/config";
import { secureToken } from "@/lib/random";
import type { GoogleSettings } from "@/server/integrations/settings";

export const GOOGLE_REDIRECT_PATH = "/auth/google/callback";
export const googleRedirectUri = () => `${config.appUrl}${GOOGLE_REDIRECT_PATH}`;

export interface OAuthState {
  state: string;
  verifier: string;
  next: string;
}

/** Builds Google's consent URL with CSRF state and a PKCE challenge. */
export function googleAuthorizeUrl(settings: GoogleSettings): { url: string; pending: OAuthState } {
  const state = secureToken();
  const verifier = secureToken();
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: settings.clientId,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), pending: { state, verifier, next: "" } };
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

/**
 * Exchanges the code for tokens. The ID token comes straight from Google's
 * token endpoint over TLS, so (per OpenID Connect) its claims can be trusted
 * after checking issuer, audience, expiry and that the email is verified.
 */
export async function exchangeGoogleCode(settings: GoogleSettings, code: string, verifier: string): Promise<GoogleProfile> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google token exchange failed (${response.status}): ${(await response.text()).slice(0, 200)}`);
  const { id_token: idToken } = (await response.json()) as { id_token?: string };
  if (!idToken) throw new Error("Google returned no ID token");

  const claims = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
  if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com") throw new Error("Unexpected token issuer");
  if (claims.aud !== settings.clientId) throw new Error("Token was issued for another app");
  if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) throw new Error("Token expired");
  if (claims.email_verified !== true || typeof claims.email !== "string" || typeof claims.sub !== "string") {
    throw new Error("Google account has no verified email");
  }
  return {
    sub: claims.sub,
    email: claims.email,
    name: typeof claims.name === "string" ? claims.name : claims.email.split("@")[0]!,
    picture: typeof claims.picture === "string" ? claims.picture : null,
  };
}
