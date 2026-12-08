"use client";

import { useActionState } from "react";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { resendEmailCodeAction, verifyEmailAction } from "@/server/actions/auth.actions";
import { initialActionState } from "@/lib/validation";

export function VerifyEmailForm({ next }: { next?: string }) {
  const [state, action] = useFormAction(verifyEmailAction);
  const [resendState, resend, resending] = useActionState(resendEmailCodeAction, initialActionState);
  return (
    <div className="space-y-4">
      <Form state={state} action={action} className="space-y-4">
        {next && <input type="hidden" name="next" value={next} />}
        <Field label="6-digit code" name="code" errors={state.fieldErrors?.code}>
          {(p) => <Input {...p} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" required autoFocus className="text-center text-lg tracking-[0.5em]" />}
        </Field>
        <FormMessage state={state} />
        <SubmitButton size="lg" className="w-full" pendingLabel="Verifying…">Verify email</SubmitButton>
      </Form>
      <form action={resend} className="text-center text-sm">
        <FormMessage state={resendState} />
        <button type="submit" disabled={resending} className="mt-2 font-medium text-brand hover:underline disabled:opacity-60">
          {resending ? "Sending…" : "Send me a new code"}
        </button>
      </form>
    </div>
  );
}
