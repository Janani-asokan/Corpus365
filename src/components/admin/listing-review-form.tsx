"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { reviewListingAction } from "@/server/actions/admin.actions";
import { Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

/** Approve, reject (with reasons) or suspend a listing. The server enforces which apply. */
export function ListingReviewForm({ productId, mode }: { productId: string; mode: "review" | "live" | "suspended" }) {
  const [state, action] = useFormAction(reviewListingAction);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <Form state={state} action={action} className="space-y-2">
      <input type="hidden" name="productId" value={productId} />
      <label htmlFor={`note-${productId}`} className="sr-only">Notes for the publisher</label>
      <Textarea id={`note-${productId}`} name="note" rows={2} placeholder={mode === "review" ? "Notes for the publisher (required to reject)" : "Reason (required to suspend)"} />
      <div className="flex flex-wrap gap-2">
        {mode !== "live" && <SubmitButton size="sm" name="decision" value="approved" pendingLabel="Saving…">{mode === "suspended" ? "Reinstate (approved)" : "Approve"}</SubmitButton>}
        {mode !== "live" && <SubmitButton size="sm" variant="secondary" name="decision" value="rejected" pendingLabel="Saving…">Reject</SubmitButton>}
        {mode === "live" && <SubmitButton size="sm" variant="danger" name="decision" value="suspended" pendingLabel="Saving…">Suspend</SubmitButton>}
      </div>
      <FormMessage state={state} />
    </Form>
  );
}
