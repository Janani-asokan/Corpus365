import { getIntegration, type WhatsAppSettings } from "@/server/integrations/settings";

/** Sends a one-time code on WhatsApp through the configured provider. */
export async function sendOtpWhatsApp(phone: string, code: string): Promise<void> {
  const settings = await getIntegration("whatsapp");
  if (!settings) {
    if (process.env.NODE_ENV === "production") throw new Error("WhatsApp provider is not configured");
    console.info(`\n[whatsapp] To: ${phone}\n[whatsapp] Your Corpus365 code is ${code}\n`);
    return;
  }
  await sendWith(settings, phone, code);
}

export async function sendWith(settings: WhatsAppSettings, phone: string, code: string): Promise<void> {
  let response: Response;
  if (settings.provider === "meta") {
    // An "authentication" template: the code fills the body and the copy-code button.
    response = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(settings.phoneNumberId)}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone.replace(/^\+/, ""),
        type: "template",
        template: {
          name: settings.templateName,
          language: { code: settings.language },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
          ],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } else {
    const from = settings.from.startsWith("whatsapp:") ? settings.from : `whatsapp:${settings.from}`;
    const body = new URLSearchParams({ To: `whatsapp:${phone}`, From: from, ContentSid: settings.contentSid, ContentVariables: JSON.stringify({ 1: code }) });
    response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(settings.accountSid)}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${settings.accountSid}:${settings.authToken}`).toString("base64")}` },
      body,
      signal: AbortSignal.timeout(10_000),
    });
  }
  if (!response.ok) throw new Error(`[whatsapp] ${settings.provider} rejected the message (${response.status}): ${(await response.text()).slice(0, 300)}`);
}

/** Whether WhatsApp OTP can be offered: a provider is set up, or codes go to the dev log. */
export async function whatsappAvailable(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  return Boolean(await getIntegration("whatsapp"));
}
