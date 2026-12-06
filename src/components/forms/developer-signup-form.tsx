"use client";

import Link from "next/link";
import { Form, useFormAction } from "@/components/ui/form";
import { developerSignupAction } from "@/server/actions/developer.actions";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function DeveloperSignupForm() {
  const [state, action] = useFormAction(developerSignupAction);
  const errors = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-4">
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-ink">Publisher</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company or publisher name" name="displayName" errors={errors.displayName} hint="Shown on your application pages.">{(p) => <Input {...p} autoComplete="organization" required />}</Field>
          <Field label="Website" name="website" optional errors={errors.website}>{(p) => <Input {...p} type="url" placeholder="https://" />}</Field>
          <Field label="Country" name="country" errors={errors.country}>{(p) => <Input {...p} defaultValue="India" autoComplete="country-name" required />}</Field>
          <Field label="Customer support email" name="supportEmail" errors={errors.supportEmail}>{(p) => <Input {...p} type="email" required />}</Field>
        </div>
      </fieldset>
      <fieldset className="space-y-4 border-t border-line pt-5">
        <legend className="text-sm font-semibold text-ink">Your sign-in</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" name="name" errors={errors.name}>{(p) => <Input {...p} autoComplete="name" required />}</Field>
          <Field label="Phone" name="phone" errors={errors.phone}>{(p) => <Input {...p} type="tel" autoComplete="tel" required />}</Field>
        </div>
        <Field label="Email" name="email" errors={errors.email}>{(p) => <Input {...p} type="email" autoComplete="email" required />}</Field>
        <Field label="Password" name="password" errors={errors.password} hint="At least 8 characters, with a letter and a number.">{(p) => <Input {...p} type="password" autoComplete="new-password" required />}</Field>
      </fieldset>
      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="agreement" defaultChecked={state.values?.agreement === "on"} className="mt-0.5 size-4 accent-[var(--color-brand)]" />
          <span>I accept the <Link href="/legal/publisher-terms" target="_blank" className="font-medium text-brand underline">publisher terms</Link>, including that every application is reviewed before it is published.</span>
        </label>
        {errors.agreement && <p className="mt-1 text-xs font-medium text-danger">{errors.agreement[0]}</p>}
      </div>
      <FormMessage state={state} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Creating account…">Create publisher account</SubmitButton>
    </Form>
  );
}
