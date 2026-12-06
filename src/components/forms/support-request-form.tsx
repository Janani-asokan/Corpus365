"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { supportRequestAction } from "@/server/actions/marketplace.actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function SupportRequestForm({ apps }: { apps: { id: string; name: string }[] }) {
  const [state, action] = useFormAction(supportRequestAction);
  const e = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-4">
      <Field label="About" name="productId" optional hint="Requests about an application go to its publisher.">
        {(p) => (
          <Select {...p} defaultValue="">
            <option value="">My account or billing (Corpus365)</option>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Subject" name="subject" errors={e.subject}>{(p) => <Input {...p} required />}</Field>
      <Field label="How can we help?" name="message" errors={e.message}>{(p) => <Textarea {...p} rows={5} required />}</Field>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">Send request</SubmitButton>
    </Form>
  );
}
