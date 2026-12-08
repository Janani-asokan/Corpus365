import { getIntegration, type EmailSettings } from "@/server/integrations/settings";

export interface Email {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(email: Email): Promise<void>;
}

/** Development fallback: prints emails to the server log instead of sending them. */
class ConsoleMailer implements Mailer {
  async send(email: Email): Promise<void> {
    console.info(`\n[mail] To: ${email.to}\n[mail] Subject: ${email.subject}\n${email.text}\n`);
  }
}

/** Sends through the provider an admin configured (Resend or Brevo HTTP APIs). */
class ProviderMailer implements Mailer {
  async send(email: Email): Promise<void> {
    const settings = await getIntegration("email");
    if (!settings) return new ConsoleMailer().send(email);
    await sendWith(settings, email);
  }
}

export async function sendWith(settings: EmailSettings, email: Email): Promise<void> {
  const response =
    settings.provider === "resend"
      ? await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${settings.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: `${settings.fromName} <${settings.fromEmail}>`, to: [email.to], subject: email.subject, text: email.text }),
          signal: AbortSignal.timeout(10_000),
        })
      : await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": settings.apiKey, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ sender: { email: settings.fromEmail, name: settings.fromName }, to: [{ email: email.to }], subject: email.subject, textContent: email.text }),
          signal: AbortSignal.timeout(10_000),
        });
  if (!response.ok) {
    throw new Error(`[mail] ${settings.provider} rejected the email (${response.status}): ${(await response.text()).slice(0, 300)}`);
  }
}

let override: Mailer | null = null;
const providerMailer = new ProviderMailer();

export function getMailer(): Mailer {
  return override ?? providerMailer;
}

/** Tests replace the mailer to capture messages. */
export function setMailer(next: Mailer | null): void {
  override = next;
}

/**
 * Whether emails actually reach inboxes. In development the console mailer
 * counts (codes appear in the server log); in production a provider is needed.
 */
export async function emailDeliveryAvailable(): Promise<boolean> {
  if (override || process.env.NODE_ENV !== "production") return true;
  return Boolean(await getIntegration("email"));
}
