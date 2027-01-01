import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { first } from "@/server/db/query";
import { integrationSettings } from "@/server/db/schema";
import { decryptJson, encryptJson } from "./crypto";
import type { RevenueRates } from "@/domain/project";

export interface EmailSettings {
  provider: "resend" | "brevo";
  apiKey: string;
  fromEmail: string;
  fromName: string;
}

export type SmsSettings =
  | { provider: "msg91"; authKey: string; templateId: string }
  | { provider: "twilio"; accountSid: string; authToken: string; from: string };

/**
 * WhatsApp OTP. Meta's WhatsApp Cloud API sends an approved "authentication"
 * template; Twilio sends an approved Content template (ContentSid).
 */
export type WhatsAppSettings =
  | { provider: "meta"; phoneNumberId: string; accessToken: string; templateName: string; language: string }
  | { provider: "twilio"; accountSid: string; authToken: string; from: string; contentSid: string };

export interface GoogleSettings {
  clientId: string;
  clientSecret: string;
}

interface SettingsMap {
  /** Revenue-sharing rates and the partner licence fee (not secret, but kept with the other admin settings). */
  revenue: RevenueRates;
  email: EmailSettings;
  sms: SmsSettings;
  whatsapp: WhatsAppSettings;
  google: GoogleSettings;
}
export type IntegrationKey = keyof SettingsMap;

/** Short cache so every page view does not decrypt settings again. */
const cache = new Map<IntegrationKey, { value: unknown; at: number }>();
const CACHE_MS = 30_000;

export async function getIntegration<K extends IntegrationKey>(key: K): Promise<SettingsMap[K] | null> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as SettingsMap[K] | null;
  const row = await first(db.select().from(integrationSettings).where(eq(integrationSettings.key, key)).limit(1));
  let value: SettingsMap[K] | null = null;
  if (row) {
    try {
      value = decryptJson<SettingsMap[K]>(row.value);
    } catch (error) {
      console.error(`[integrations] could not decrypt "${key}" settings`, error);
    }
  }
  cache.set(key, { value, at: Date.now() });
  return value;
}

export async function saveIntegration<K extends IntegrationKey>(key: K, value: SettingsMap[K], userId: string): Promise<void> {
  const encrypted = encryptJson(value);
  await db
    .insert(integrationSettings)
    .values({ key, value: encrypted, updatedBy: userId })
    .onConflictDoUpdate({ target: integrationSettings.key, set: { value: encrypted, updatedBy: userId } });
  cache.delete(key);
}

export async function removeIntegration(key: IntegrationKey): Promise<void> {
  await db.delete(integrationSettings).where(eq(integrationSettings.key, key));
  cache.delete(key);
}

/** Environment variables win over saved settings, so ops can pin values. */
export async function googleSettings(): Promise<GoogleSettings | null> {
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    return { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET };
  }
  return getIntegration("google");
}

export function clearIntegrationCache(): void {
  cache.clear();
}

/** Sign-in methods that are set up, so the sign-in pages only show working options. */
export async function signInMethods(): Promise<{ google: boolean; mobile: boolean; sms: boolean; whatsapp: boolean }> {
  const dev = process.env.NODE_ENV !== "production";
  const [google, sms, whatsapp] = await Promise.all([googleSettings(), getIntegration("sms"), getIntegration("whatsapp")]);
  const smsOn = Boolean(sms) || dev;
  const whatsappOn = Boolean(whatsapp) || dev;
  return { google: Boolean(google), mobile: smsOn || whatsappOn, sms: smsOn, whatsapp: whatsappOn };
}

/** "Google, your email, or your mobile number" for the methods that are set up. */
export function methodsPhrase(m: { google: boolean; mobile: boolean }, mobileWord: string): string {
  const parts = [m.google && "Google", "your email", m.mobile && mobileWord].filter(Boolean) as string[];
  return parts.length === 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")}${parts.length > 2 ? "," : ""} or ${parts.at(-1)}`;
}
