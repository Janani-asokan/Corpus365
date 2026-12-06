"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Form, useFormAction } from "@/components/ui/form";
import { reviewAction } from "@/server/actions/marketplace.actions";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/cn";

export function ReviewForm({ productId, existing }: { productId: string; existing?: { rating: number; title: string; body: string } | null }) {
  const [state, action] = useFormAction(reviewAction);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const errors = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-ink">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} className="cursor-pointer">
              <input type="radio" name="rating" value={i} checked={rating === i} onChange={() => setRating(i)} className="sr-only" />
              <Star className={cn("size-7 transition", i <= rating ? "fill-brand text-brand" : "text-line-strong hover:text-brand/60")} aria-hidden />
              <span className="sr-only">{i} star{i > 1 ? "s" : ""}</span>
            </label>
          ))}
        </div>
        {errors.rating && <p className="mt-1 text-xs font-medium text-danger">{errors.rating[0]}</p>}
      </fieldset>
      <Field label="Title" name="title" errors={errors.title}>{(p) => <Input {...p} defaultValue={existing?.title} required />}</Field>
      <Field label="Your review" name="body" errors={errors.body}>{(p) => <Textarea {...p} defaultValue={existing?.body} required />}</Field>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Publishing…">{existing ? "Update review" : "Publish review"}</SubmitButton>
    </Form>
  );
}
