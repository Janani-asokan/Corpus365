"use client";

import { useState } from "react";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { sendPhoneLinkAction, verifyPhoneLinkAction } from "@/server/actions/auth.actions";
import { OtpChannelButtons } from "./otp-channel-buttons";

/** Adds (or changes) the mobile number used for OTP sign-in. */
export function PhoneLinkForm({ current, sms = true, whatsapp = true }: { current: string | null; sms?: boolean; whatsapp?: boolean }) {
  const [sendState, send] = useFormAction(sendPhoneLinkAction);
  const [verifyState, verify] = useFormAction(verifyPhoneLinkAction);
  const [editing, setEditing] = useState(!current);

  if (verifyState.step === "done") return <FormMessage state={verifyState} />;

  if (!editing) {
    return (
      <button type="button" className="text-sm font-medium text-brand hover:underline" onClick={() => setEditing(true)}>
        Change mobile number
      </button>
    );
  }

  if (sendState.ok && sendState.step === "code") {
    return (
      <Form state={verifyState} action={verify} className="max-w-sm space-y-3">
        <p className="text-sm text-ink">{sendState.message}</p>
        <input type="hidden" name="phone" value={sendState.data?.phone ?? ""} />
        <input type="hidden" name="channel" value={sendState.data?.channel ?? "sms"} />
        <Field label="6-digit code" name="code" errors={verifyState.fieldErrors?.code}>
          {(p) => <Input {...p} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus className="tracking-[0.4em]" />}
        </Field>
        <FormMessage state={verifyState} />
        <SubmitButton pendingLabel="Verifying…">Verify number</SubmitButton>
      </Form>
    );
  }

  return (
    <Form state={sendState} action={send} className="max-w-md space-y-3">
      <Field label="Mobile number" name="phone" errors={sendState.fieldErrors?.phone}>
        {(p) => <Input {...p} type="tel" inputMode="tel" autoComplete="tel" placeholder="98470 12345" required />}
      </Field>
      <OtpChannelButtons sms={sms} whatsapp={whatsapp} size="md" />
      <div className="w-full"><FormMessage state={sendState} /></div>
    </Form>
  );
}
