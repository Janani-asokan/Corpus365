import type { Metadata } from "next";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { getPartnerProfile } from "@/server/services/partner.service";
import { getUser } from "@/server/services/user.service";
import { formatPhone } from "@/lib/phone";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { PasswordForm, PayoutForm, ProfileForm } from "@/components/forms/settings-forms";
import { PhoneLinkForm } from "@/components/auth/phone-link-form";
import { signInMethods } from "@/server/integrations/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser(undefined, "/settings");
  const [profile, account, methods] = await Promise.all([user.role === "partner" ? getPartnerProfile(user.id) : null, getUser(user.id), signInMethods()]);
  const verifiedPhone = account?.phoneVerifiedAt && account.phone ? account.phone : null;

  return (
    <>
      <PageHeader title="Settings" description="Your profile and the ways you sign in." />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Profile" />
          <div className="p-5"><ProfileForm defaults={user} showCompany={user.role === "client"} /></div>
        </Card>

        <Card>
          <CardHeader title="Sign-in methods" description="Use any of these to sign in to Corpus365." />
          <ul className="divide-y divide-line">
            <Method on={Boolean(account?.emailVerifiedAt)} title="Email" detail={account?.emailVerifiedAt ? `${user.email} · verified` : `${user.email} · not verified yet`} />
            <Method on={Boolean(account?.googleSub)} title="Google" detail={account?.googleSub ? "Linked to your Google account" : `Choose “Sign in with Google” using ${user.email} to link it`} />
            <li className="flex gap-4 p-5">
              <Status on={Boolean(verifiedPhone)} />
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <p className="font-medium text-ink">{methods.whatsapp ? "Mobile / WhatsApp OTP" : "Mobile OTP"}</p>
                  <p className="text-sm text-ink-muted">{verifiedPhone ? `${formatPhone(verifiedPhone)} · verified` : "Add a mobile number to sign in with a one-time code."}</p>
                </div>
                <PhoneLinkForm current={verifiedPhone} sms={methods.sms} whatsapp={methods.whatsapp} />
              </div>
            </li>
          </ul>
        </Card>

        {profile && (
          <Card>
            <CardHeader title="Payout details" description="Where we send your monthly commission." />
            <div className="p-5"><PayoutForm upi={profile.payoutUpi} /></div>
          </Card>
        )}
        <Card>
          <CardHeader title="Password" />
          <div className="p-5"><PasswordForm hasPassword={Boolean(account?.passwordHash)} /></div>
        </Card>
      </div>
    </>
  );
}

function Status({ on }: { on: boolean }) {
  return on ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="On" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-ink-muted" aria-label="Off" />;
}

function Method({ on, title, detail }: { on: boolean; title: string; detail: string }) {
  return (
    <li className="flex gap-4 p-5">
      <Status on={on} />
      <div>
        <p className="font-medium text-ink">{title}</p>
        <p className="text-sm text-ink-muted">{detail}</p>
      </div>
    </li>
  );
}
