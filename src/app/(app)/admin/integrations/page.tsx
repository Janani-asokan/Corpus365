import type { Metadata } from "next";
import { Mail, MessageCircle, MessageSquareText, KeyRound } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getIntegration } from "@/server/integrations/settings";
import { googleRedirectUri } from "@/server/auth/google";
import { removeIntegrationAction } from "@/server/actions/integration.actions";
import { config } from "@/lib/config";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmailIntegrationForm, GoogleIntegrationForm, SmsIntegrationForm, WhatsAppIntegrationForm } from "@/components/admin/integration-forms";

export const metadata: Metadata = { title: "Integrations" };

/** Last four characters only: enough to recognise a key, useless to anyone else. */
const hint = (secret: string) => `ends ${secret.slice(-4)}`;

export default async function IntegrationsPage() {
  await requireUser(["admin"], "/admin/integrations");
  const [email, sms, whatsapp, google] = await Promise.all([getIntegration("email"), getIntegration("sms"), getIntegration("whatsapp"), getIntegration("google")]);
  const googleFromEnv = Boolean(process.env.GOOGLE_CLIENT_ID);

  return (
    <>
      <PageHeader title="Integrations" description="Paste your keys here to switch on Google sign-in, SMS and WhatsApp codes, and email. Keys are encrypted before they are stored and never shown again in full." />
      <div className="space-y-6">
        <Section icon={<Mail className="size-5" />} title="Email delivery" on={Boolean(email)} keyName="email"
          description="Verification codes, receipts, licence keys and password resets. Until this is set, new accounts are not asked to verify their email.">
          <EmailIntegrationForm saved={email ? { provider: email.provider, fromEmail: email.fromEmail, fromName: email.fromName, keyHint: hint(email.apiKey) } : null} />
        </Section>

        <Section icon={<MessageSquareText className="size-5" />} title="SMS (mobile OTP)" on={Boolean(sms)} keyName="sms"
          description="Sends one-time codes for mobile sign-in. Indian numbers need a DLT-registered OTP template.">
          <SmsIntegrationForm
            saved={sms ? (sms.provider === "msg91" ? { provider: "msg91", templateId: sms.templateId, keyHint: hint(sms.authKey) } : { provider: "twilio", accountSid: sms.accountSid, from: sms.from, keyHint: hint(sms.authToken) }) : null}
          />
        </Section>

        <Section icon={<MessageCircle className="size-5" />} title="WhatsApp (OTP)" on={Boolean(whatsapp)} keyName="whatsapp"
          description="Sends sign-in and sign-up codes on WhatsApp. People then choose WhatsApp or SMS on the sign-in page.">
          <WhatsAppIntegrationForm
            saved={whatsapp ? (whatsapp.provider === "meta" ? { provider: "meta", phoneNumberId: whatsapp.phoneNumberId, templateName: whatsapp.templateName, language: whatsapp.language, keyHint: hint(whatsapp.accessToken) } : { provider: "twilio", accountSid: whatsapp.accountSid, from: whatsapp.from, contentSid: whatsapp.contentSid, keyHint: hint(whatsapp.authToken) }) : null}
          />
        </Section>

        <Section icon={<KeyRound className="size-5" />} title="Sign in with Google" on={Boolean(google) || googleFromEnv} keyName={googleFromEnv ? undefined : "google"}
          description={googleFromEnv ? "Configured through server environment variables." : "Lets people sign up and sign in with their Google account."}>
          {!googleFromEnv && <GoogleIntegrationForm saved={google ? { clientId: google.clientId, keyHint: hint(google.clientSecret) } : null} redirectUri={googleRedirectUri()} origin={config.appUrl} />}
        </Section>
      </div>
    </>
  );
}

function Section({ icon, title, description, on, keyName, children }: { icon: React.ReactNode; title: string; description: string; on: boolean; keyName?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader
        title={<span className="flex items-center gap-2"><span className="text-brand">{icon}</span>{title}</span>}
        description={description}
        action={
          <div className="flex items-center gap-3">
            <Badge tone={on ? "success" : "neutral"}>{on ? "Connected" : "Not connected"}</Badge>
            {on && keyName && (
              <form action={removeIntegrationAction}>
                <input type="hidden" name="key" value={keyName} />
                <button type="submit" className="text-xs font-medium text-danger hover:underline">Disconnect</button>
              </form>
            )}
          </div>
        }
      />
      <div className="p-5">{children}</div>
    </Card>
  );
}
