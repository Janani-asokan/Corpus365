"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { addReleaseAction } from "@/server/actions/developer.actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function ReleaseForm({ productId }: { productId: string }) {
  const [state, action] = useFormAction(addReleaseAction);
  const e = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <Field label="Version" name="version" errors={e.version}>{(p) => <Input {...p} placeholder="1.2.0" className="max-w-40" required />}</Field>
      <Field label="Release notes" name="notes" errors={e.notes}>{(p) => <Textarea {...p} rows={3} placeholder="What's new, improved or fixed" required />}</Field>
      <FormMessage state={state} />
      <SubmitButton size="sm" variant="secondary" pendingLabel="Publishing…">Publish release notes</SubmitButton>
    </Form>
  );
}
