import { getIntegration, type SmsSettings } from "@/server/integrations/settings";

/** Sends a one-time code by SMS through the configured provider. */
export async function sendOtpSms(phone: string, code: string): Promise<void> {
  const settings = await getIntegration("sms");
  if (!settings) {
    if (process.env.NODE_ENV === "production") throw new Error("SMS provider is not configured");
    console.info(`\n[sms] To: ${phone}\n[sms] Your Corpus365 code is ${code}\n`);
    return;
  }
  await sendWith(settings, phone, code);
}

export async function sendWith(settings: SmsSettings, phone: string, code: string): Promise<void> {
  let response: Response;
  if (settings.provider === "msg91") {
    // MSG91 OTP API: the DLT-approved template holds the message text; we pass our own code.
    const url = new URL("https://control.msg91.com/api/v5/otp");
    url.searchParams.set("template_id", settings.templateId);
    url.searchParams.set("mobile", phone.replace(/^\+/, ""));
    url.searchParams.set("otp", code);
    url.searchParams.set("otp_expiry", "10");
    response = await fetch(url, { method: "POST", headers: { authkey: settings.authKey, "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(10_000) });
  } else {
    const body = new URLSearchParams({ To: phone, Body: `${code} is your Corpus365 verification code. It expires in 10 minutes. Do not share it.` });
    body.set(settings.from.startsWith("MG") ? "MessagingServiceSid" : "From", settings.from);
    response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(settings.accountSid)}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${settings.accountSid}:${settings.authToken}`).toString("base64")}` },
      body,
      signal: AbortSignal.timeout(10_000),
    });
  }
  if (!response.ok) throw new Error(`[sms] ${settings.provider} rejected the message (${response.status}): ${(await response.text()).slice(0, 300)}`);
  if (settings.provider === "msg91") {
    const json = (await response.json().catch(() => null)) as { type?: string; message?: string } | null;
    if (json?.type === "error") throw new Error(`[sms] msg91: ${json.message}`);
  }
}

export async function smsDeliveryAvailable(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  return Boolean(await getIntegration("sms"));
}

/** Whether mobile OTP can be offered: a provider is set up, or codes go to the dev log. */
export async function smsAvailable(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  return Boolean(await getIntegration("sms"));
}
