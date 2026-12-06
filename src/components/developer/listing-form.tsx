"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { saveListingAction } from "@/server/actions/developer.actions";
import { APP_CATEGORIES, INDUSTRIES } from "@/domain/marketplace";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export interface ListingDefaults {
  id?: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  industries: string[];
  features: string[];
  websiteUrl: string | null;
  documentationUrl: string | null;
  demoVideoUrl: string | null;
  supportEmail: string | null;
  supportUrl: string | null;
  systemRequirements: string | null;
  trialDays: number | null;
  monthlyPrice: number | null;
  yearlyPrice: number | null;
}

const rupees = (paise: number | null) => (paise === null ? "" : String(paise / 100));

export function ListingForm({ defaults, disabled }: { defaults: ListingDefaults; disabled?: boolean }) {
  const [state, action] = useFormAction(saveListingAction);
  const e = state.fieldErrors ?? {};
  const chosen = new Set(defaults.industries);

  return (
    <Form state={state} action={action} className="space-y-8">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      <fieldset disabled={disabled} className="space-y-8 disabled:opacity-60">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Application details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Application name" name="name" errors={e.name}>{(p) => <Input {...p} defaultValue={defaults.name} maxLength={60} required />}</Field>
            <Field label="Category" name="category" errors={e.category}>
              {(p) => (
                <Select {...p} defaultValue={defaults.category} required>
                  <option value="" disabled>Choose a category</option>
                  {APP_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </Select>
              )}
            </Field>
          </div>
          <Field label="Short description" name="tagline" errors={e.tagline} hint="One line shown on cards and search results (10–140 characters).">
            {(p) => <Input {...p} defaultValue={defaults.tagline} maxLength={140} required />}
          </Field>
          <Field label="Overview" name="description" errors={e.description} hint="Who it's for, the problem it solves and how. Plain text; blank lines become paragraphs.">
            {(p) => <Textarea {...p} defaultValue={defaults.description} rows={7} required />}
          </Field>
          <Field label="Key features" name="features" errors={e.features} hint="One feature per line (at least 3, up to 12).">
            {(p) => <Textarea {...p} defaultValue={defaults.features.join("\n")} rows={5} required />}
          </Field>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">Supported industries</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {INDUSTRIES.map((i) => (
                <label key={i.slug} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm hover:border-line-strong">
                  <input type="checkbox" name="industries" value={i.slug} defaultChecked={chosen.has(i.slug)} className="size-4 accent-[var(--color-brand)]" />
                  {i.name}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="space-y-4 border-t border-line pt-8">
          <h2 className="text-lg font-semibold">Pricing</h2>
          <p className="text-sm">Set plans to sell subscriptions through Corpus365 checkout (GST added at checkout). Leave both blank if customers sign up on your website.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Monthly price (₹)" name="monthlyPrice" optional errors={e.monthlyPrice}>{(p) => <Input {...p} inputMode="decimal" defaultValue={rupees(defaults.monthlyPrice)} placeholder="e.g. 999" />}</Field>
            <Field label="Yearly price (₹)" name="yearlyPrice" optional errors={e.yearlyPrice}>{(p) => <Input {...p} inputMode="decimal" defaultValue={rupees(defaults.yearlyPrice)} placeholder="e.g. 9999" />}</Field>
            <Field label="Free trial (days)" name="trialDays" optional errors={e.trialDays} hint="1–90 days; needs at least one plan.">{(p) => <Input {...p} inputMode="numeric" defaultValue={defaults.trialDays ?? ""} />}</Field>
          </div>
        </section>

        <section className="space-y-4 border-t border-line pt-8">
          <h2 className="text-lg font-semibold">Links, support and requirements</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Application website" name="websiteUrl" optional errors={e.websiteUrl}>{(p) => <Input {...p} type="url" defaultValue={defaults.websiteUrl ?? ""} placeholder="https://" />}</Field>
            <Field label="Demo video (YouTube or Vimeo)" name="demoVideoUrl" optional errors={e.demoVideoUrl}>{(p) => <Input {...p} type="url" defaultValue={defaults.demoVideoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=…" />}</Field>
            <Field label="Documentation link" name="documentationUrl" optional errors={e.documentationUrl} hint="Or upload a PDF below.">{(p) => <Input {...p} type="url" defaultValue={defaults.documentationUrl ?? ""} placeholder="https://" />}</Field>
            <Field label="Help centre link" name="supportUrl" optional errors={e.supportUrl}>{(p) => <Input {...p} type="url" defaultValue={defaults.supportUrl ?? ""} placeholder="https://" />}</Field>
            <Field label="Customer support email" name="supportEmail" errors={e.supportEmail}>{(p) => <Input {...p} type="email" defaultValue={defaults.supportEmail ?? ""} required />}</Field>
          </div>
          <Field label="System requirements" name="systemRequirements" optional errors={e.systemRequirements}>
            {(p) => <Textarea {...p} defaultValue={defaults.systemRequirements ?? ""} rows={3} placeholder="e.g. Any modern browser. Android 9+ for the mobile app." />}
          </Field>
        </section>
      </fieldset>
      <FormMessage state={state} />
      {!disabled && <SubmitButton size="lg" pendingLabel="Saving…">{defaults.id ? "Save changes" : "Create draft"}</SubmitButton>}
    </Form>
  );
}
