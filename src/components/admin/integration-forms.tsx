"use client";

import { useActionState, useState } from "react";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { CopyButton } from "@/components/ui/copy-button";
import {
  saveEmailIntegrationAction,
  saveGoogleIntegrationAction,
  saveSmsIntegrationAction,
  testEmailAction,
  testSmsAction,
} from "@/server/actions/integration.actions";
import { initialActionState } from "@/lib/validation";

const KEEP = "Leave blank to keep the saved key";

export function EmailIntegrationForm({ saved }: { saved: { provider: string; fromEmail: string; fromName: string; keyHint: string } | null }) {
  const [state, action] = useFormAction(saveEmailIntegrationAction);
  const [testState, test, testing] = useActionState(testEmailAction, initialActionState);
  const e = state.fieldErrors ?? {};
  return (
    <div className="space-y-4">
      <Form state={state} action={action} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Provider" name="provider" errors={e.provider}>
            {(p) => (
              <Select {...p} defaultValue={saved?.provider ?? "brevo"}>
                <option value="brevo">Brevo (free: 300 emails/day)</option>
                <option value="resend">Resend (free: 3,000 emails/month)</option>
              </Select>
            )}
          </Field>
          <Field label="API key" name="apiKey" errors={e.apiKey} hint={saved ? `${KEEP} (${saved.keyHint})` : "From the provider’s dashboard."}>
            {(p) => <Input {...p} type="password" autoComplete="off" required={!saved} />}
          </Field>
          <Field label="Send from (email)" name="fromEmail" errors={e.fromEmail} hint="An address on a domain you verified with the provider.">
            {(p) => <Input {...p} type="email" defaultValue={saved?.fromEmail ?? "no-reply@corpus365.com"} required />}
          </Field>
          <Field label="Sender name" name="fromName" errors={e.fromName}>
            {(p) => <Input {...p} defaultValue={saved?.fromName ?? "Corpus365"} required />}
          </Field>
        </div>
        <FormMessage state={state} />
        <SubmitButton pendingLabel="Saving…">Save email settings</SubmitButton>
      </Form>
      {saved && (
        <form action={test} className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <button type="submit" disabled={testing} className="text-sm font-medium text-brand hover:underline disabled:opacity-60">{testing ? "Sending…" : "Send a test email to me"}</button>
          <div className="w-full"><FormMessage state={testState} /></div>
        </form>
      )}
    </div>
  );
}

export function SmsIntegrationForm({ saved }: { saved: { provider: "msg91" | "twilio"; templateId?: string; accountSid?: string; from?: string; keyHint: string } | null }) {
  const [state, action] = useFormAction(saveSmsIntegrationAction);
  const [testState, test] = useFormAction(testSmsAction);
  const [provider, setProvider] = useState<"msg91" | "twilio">(saved?.provider ?? "msg91");
  const e = state.fieldErrors ?? {};
  const keep = saved?.provider === provider;
  return (
    <div className="space-y-4">
      <Form state={state} action={action} className="space-y-4">
        <Field label="Provider" name="provider" errors={e.provider}>
          {(p) => (
            <Select {...p} value={provider} onChange={(ev) => setProvider(ev.target.value as "msg91" | "twilio")}>
              <option value="msg91">MSG91 (India, DLT template)</option>
              <option value="twilio">Twilio</option>
            </Select>
          )}
        </Field>
        {provider === "msg91" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Auth key" name="authKey" errors={e.authKey} hint={keep ? `${KEEP} (${saved!.keyHint})` : "MSG91 → API → Auth key."}>
              {(p) => <Input {...p} type="password" autoComplete="off" required={!keep} />}
            </Field>
            <Field label="OTP template ID" name="templateId" errors={e.templateId} hint="Your DLT-approved OTP template in MSG91.">
              {(p) => <Input {...p} defaultValue={saved?.templateId ?? ""} required />}
            </Field>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Account SID" name="accountSid" errors={e.accountSid}>
              {(p) => <Input {...p} defaultValue={saved?.accountSid ?? ""} required />}
            </Field>
            <Field label="Auth token" name="authToken" errors={e.authToken} hint={keep ? `${KEEP} (${saved!.keyHint})` : undefined}>
              {(p) => <Input {...p} type="password" autoComplete="off" required={!keep} />}
            </Field>
            <Field label="From number or MG… SID" name="from" errors={e.from}>
              {(p) => <Input {...p} defaultValue={saved?.from ?? ""} required />}
            </Field>
          </div>
        )}
        <FormMessage state={state} />
        <SubmitButton pendingLabel="Saving…">Save SMS settings</SubmitButton>
      </Form>
      {saved && (
        <Form state={testState} action={test} className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <Field label="Send a test code to" name="phone" errors={testState.fieldErrors?.phone} className="min-w-56">
            {(p) => <Input {...p} type="tel" placeholder="98470 12345" required />}
          </Field>
          <SubmitButton variant="secondary" pendingLabel="Sending…">Send test SMS</SubmitButton>
          <div className="w-full"><FormMessage state={testState} /></div>
        </Form>
      )}
    </div>
  );
}

export function GoogleIntegrationForm({ saved, redirectUri, origin }: { saved: { clientId: string; keyHint: string } | null; redirectUri: string; origin: string }) {
  const [state, action] = useFormAction(saveGoogleIntegrationAction);
  const e = state.fieldErrors ?? {};
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-muted">
        <li>Google Cloud Console → APIs &amp; Services → Credentials → Create credentials → OAuth client ID → <span className="font-medium text-ink">Web application</span>.</li>
        <li>Authorised JavaScript origin: <Code value={origin} /></li>
        <li>Authorised redirect URI: <Code value={redirectUri} /></li>
        <li>Paste the client ID and secret below.</li>
      </ol>
      <Form state={state} action={action} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client ID" name="clientId" errors={e.clientId}>
            {(p) => <Input {...p} defaultValue={saved?.clientId ?? ""} placeholder="…apps.googleusercontent.com" required />}
          </Field>
          <Field label="Client secret" name="clientSecret" errors={e.clientSecret} hint={saved ? `${KEEP} (${saved.keyHint})` : undefined}>
            {(p) => <Input {...p} type="password" autoComplete="off" required={!saved} />}
          </Field>
        </div>
        <FormMessage state={state} />
        <SubmitButton pendingLabel="Saving…">Save Google sign-in</SubmitButton>
      </Form>
    </div>
  );
}

function Code({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded bg-paper px-1.5 py-0.5 font-mono text-xs text-ink">
      {value} <CopyButton value={value} />
    </span>
  );
}
