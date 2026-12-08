"use client";

import { useState } from "react";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { completePhoneSignupAction, sendPhoneOtpAction, verifyPhoneOtpAction } from "@/server/actions/auth.actions";
import type { ActionState } from "@/lib/validation";

/**
 * Mobile OTP in three steps: number → 6-digit code → (new numbers only)
 * business details. Each step is a server action; nothing is trusted client-side.
 */
export function PhoneOtpForm({ next }: { next?: string }) {
  const [sendState, send] = useFormAction(sendPhoneOtpAction);
  const [verifyState, verify] = useFormAction(verifyPhoneOtpAction);
  const [signupState, signup] = useFormAction(completePhoneSignupAction);
  const [restarted, setRestarted] = useState(0);

  const sent = sendState.ok && sendState.step === "code" && restarted < 1;
  const profile = verifyState.ok && verifyState.step === "profile";
  const phone = (profile ? verifyState.data : sendState.data)?.phone ?? "";
  const masked = (profile ? verifyState.data : sendState.data)?.masked ?? "";

  if (profile) {
    const errors = signupState.fieldErrors ?? {};
    return (
      <Form state={signupState} action={signup} className="space-y-4">
        <StepNote state={verifyState} />
        {next && <input type="hidden" name="next" value={next} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" name="name" errors={errors.name}>{(p) => <Input {...p} autoComplete="name" required autoFocus />}</Field>
          <Field label="Business name" name="companyName" errors={errors.companyName}>{(p) => <Input {...p} autoComplete="organization" required />}</Field>
        </div>
        <Field label="Work email" name="email" errors={errors.email} hint="Invoices and licence keys are sent here.">
          {(p) => <Input {...p} type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Field label="City" name="city" errors={errors.city}>{(p) => <Input {...p} autoComplete="address-level2" required />}</Field>
        <FormMessage state={signupState.ok ? {} : signupState} />
        <SubmitButton size="lg" className="w-full" pendingLabel="Creating account…">Create account</SubmitButton>
        <p className="text-center text-xs text-ink-muted">Mobile {masked} is verified.</p>
      </Form>
    );
  }

  if (sent) {
    return (
      <Form state={verifyState} action={verify} className="space-y-4">
        <StepNote state={sendState} />
        <input type="hidden" name="phone" value={phone} />
        {next && <input type="hidden" name="next" value={next} />}
        <Field label="6-digit code" name="code" errors={verifyState.fieldErrors?.code}>
          {(p) => (
            <Input {...p} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} placeholder="••••••" required autoFocus className="text-center text-lg tracking-[0.5em]" />
          )}
        </Field>
        <FormMessage state={verifyState.ok ? {} : verifyState} />
        <SubmitButton size="lg" className="w-full" pendingLabel="Verifying…">Verify and continue</SubmitButton>
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="font-medium text-brand hover:underline" onClick={() => setRestarted((n) => n + 1)}>
            Change number
          </button>
          <span className="text-ink-muted">Code sent to {masked}</span>
        </div>
      </Form>
    );
  }

  return (
    <Form state={sendState} action={(form) => { setRestarted(0); return send(form); }} className="space-y-4">
      <Field label="Mobile number" name="phone" errors={sendState.fieldErrors?.phone} hint="We’ll text you a 6-digit code. Standard SMS rates may apply.">
        {(p) => (
          <div className="flex">
            <span className="inline-flex items-center rounded-l-lg border border-r-0 border-line-strong bg-paper px-3 text-sm font-medium text-ink">+91</span>
            <Input {...p} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98470 12345" required className="rounded-l-none" defaultValue={phone ? phone.replace(/^\+91/, "") : undefined} />
          </div>
        )}
      </Field>
      <FormMessage state={sendState.ok ? {} : sendState} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Sending code…">Send OTP</SubmitButton>
    </Form>
  );
}

function StepNote({ state }: { state: ActionState }) {
  return state.message ? <p className="rounded-lg bg-brand-tint px-3 py-2 text-sm text-ink">{state.message}</p> : null;
}
