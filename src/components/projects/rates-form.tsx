"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { Card, CardHeader } from "@/components/ui/card";
import { saveRatesAction } from "@/server/actions/project.actions";
import type { RevenueRates } from "@/domain/project";

/** Admin-only revenue-sharing rates. Not shown on any public page. */
export function RatesForm({ rates }: { rates: RevenueRates }) {
  const [state, action] = useFormAction(saveRatesAction);
  const e = state.fieldErrors ?? {};
  const pct = (bps: number) => String(bps / 100);
  return (
    <Card>
      <CardHeader
        title="Revenue-sharing rates"
        description="Working assumptions, used when a client signs off. Each project keeps the rates it was signed off with. These are visible to admins only."
      />
      <Form state={state} action={action} className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <Field label="Technologist royalty (%)" name="technologist" errors={e.technologist}>{(p) => <Input {...p} inputMode="decimal" defaultValue={pct(rates.technologistBps)} />}</Field>
          <Field label="B2B partner share (%)" name="partner" errors={e.partner}>{(p) => <Input {...p} inputMode="decimal" defaultValue={pct(rates.partnerBps)} />}</Field>
          <Field label="Corpus365 commission (%)" name="platform" errors={e.platform}>{(p) => <Input {...p} inputMode="decimal" defaultValue={pct(rates.platformBps)} />}</Field>
          <Field label="Advance (% of quotation)" name="advance" errors={e.advance}>{(p) => <Input {...p} inputMode="decimal" defaultValue={pct(rates.advanceBps)} />}</Field>
          <Field label="Yearly partner licence (₹)" name="licenceFee" errors={e.licenceFee}>{(p) => <Input {...p} inputMode="decimal" defaultValue={String(rates.licenceFee / 100)} />}</Field>
        </div>
        <p className="text-xs text-ink-muted">The VAR receives the remainder (hardware, installation and margin). Hardware-heavy packages may need lower rates.</p>
        <FormMessage state={state} />
        <SubmitButton pendingLabel="Saving…">Save rates</SubmitButton>
      </Form>
    </Card>
  );
}
