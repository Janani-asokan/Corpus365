"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { respondSupportAction } from "@/server/actions/developer.actions";
import { Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function SupportReplyForm({ requestId }: { requestId: string }) {
  const [state, action] = useFormAction(respondSupportAction);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <Form state={state} action={action} className="mt-3 space-y-2">
      <input type="hidden" name="requestId" value={requestId} />
      <label htmlFor={`reply-${requestId}`} className="sr-only">Reply</label>
      <Textarea id={`reply-${requestId}`} name="response" rows={3} placeholder="Write your reply. The customer is emailed." required />
      <FormMessage state={state} />
      <SubmitButton size="sm" pendingLabel="Sending…">Send reply</SubmitButton>
    </Form>
  );
}
