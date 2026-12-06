"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { enquiryAction } from "@/server/actions/marketplace.actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function EnquiryForm({ productId, defaults }: { productId: string; defaults?: { name?: string; email?: string; company?: string | null; phone?: string | null } }) {
  const [state, action] = useFormAction(enquiryAction);
  const errors = state.fieldErrors ?? {};
  if (state.ok) return <FormMessage state={state} />;
  return (
    <Form state={state} action={action} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your name" name="name" errors={errors.name}>{(p) => <Input {...p} autoComplete="name" defaultValue={defaults?.name} required />}</Field>
        <Field label="Email" name="email" errors={errors.email}>{(p) => <Input {...p} type="email" autoComplete="email" defaultValue={defaults?.email} required />}</Field>
        <Field label="Company" name="company" optional errors={errors.company}>{(p) => <Input {...p} autoComplete="organization" defaultValue={defaults?.company ?? ""} />}</Field>
        <Field label="Phone" name="phone" optional errors={errors.phone}>{(p) => <Input {...p} type="tel" autoComplete="tel" defaultValue={defaults?.phone ?? ""} />}</Field>
      </div>
      <Field label="Your question" name="message" errors={errors.message}>
        {(p) => <Textarea {...p} placeholder="e.g. Can we use it across three branches? Do you offer a live demo?" required />}
      </Field>
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel="Sending…">Send to publisher</SubmitButton>
    </Form>
  );
}
