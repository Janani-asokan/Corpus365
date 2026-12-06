"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { updateDeveloperProfileAction } from "@/server/actions/developer.actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function DeveloperProfileForm({ defaults }: { defaults: { displayName: string; website: string | null; bio: string | null; country: string; supportEmail: string } }) {
  const [state, action] = useFormAction(updateDeveloperProfileAction);
  const e = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Publisher name" name="displayName" errors={e.displayName}>{(p) => <Input {...p} defaultValue={defaults.displayName} required />}</Field>
        <Field label="Website" name="website" optional errors={e.website}>{(p) => <Input {...p} type="url" defaultValue={defaults.website ?? ""} placeholder="https://" />}</Field>
        <Field label="Country" name="country" errors={e.country}>{(p) => <Input {...p} defaultValue={defaults.country} required />}</Field>
        <Field label="Customer support email" name="supportEmail" errors={e.supportEmail}>{(p) => <Input {...p} type="email" defaultValue={defaults.supportEmail} required />}</Field>
      </div>
      <Field label="About your company" name="bio" optional errors={e.bio} hint="Shown on your public publisher page.">{(p) => <Textarea {...p} defaultValue={defaults.bio ?? ""} rows={4} />}</Field>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
    </Form>
  );
}
