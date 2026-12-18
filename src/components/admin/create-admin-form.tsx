"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { createAdminAction } from "@/server/actions/admin.actions";

/** Adds another administrator with their own email and password. */
export function CreateAdminForm() {
  const [state, action] = useFormAction(createAdminAction);
  const e = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name" name="name" errors={e.name}>{(p) => <Input {...p} autoComplete="off" required />}</Field>
        <Field label="Email" name="email" errors={e.email}>{(p) => <Input {...p} type="email" autoComplete="off" required />}</Field>
        <Field label="Password" name="password" errors={e.password} hint="8+ characters with a letter and a number.">
          {(p) => <Input {...p} type="password" autoComplete="new-password" required />}
        </Field>
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Creating…">Create admin account</SubmitButton>
    </Form>
  );
}
