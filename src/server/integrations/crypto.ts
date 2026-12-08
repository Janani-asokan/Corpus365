import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { config } from "@/lib/config";

/**
 * Secrets that admins enter in the app (provider API keys) are encrypted with
 * AES-256-GCM before they reach the database. The key is derived from a server
 * secret that lives only in the server's environment, so a database backup on
 * its own does not reveal them.
 */
function key(): Buffer {
  const secret = process.env.INTEGRATIONS_KEY || process.env.CRON_SECRET || (config.isProduction ? "" : "corpus365-development-only");
  if (!secret) throw new Error("INTEGRATIONS_KEY (or CRON_SECRET) must be set to store provider credentials.");
  return Buffer.from(hkdfSync("sha256", secret, "corpus365", "integration-settings", 32));
}

export function encryptJson(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decryptJson<T>(payload: string): T {
  const [iv, tag, data] = payload.split(".").map((p) => Buffer.from(p, "base64url"));
  if (!iv || !tag || !data) throw new Error("Malformed encrypted value");
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")) as T;
}
