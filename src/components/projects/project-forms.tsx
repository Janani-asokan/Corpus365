"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { Button } from "@/components/ui/button";
import { createProjectAction, projectStepAction } from "@/server/actions/project.actions";
import { SOLUTION_AREAS, type ProjectAction } from "@/domain/project";
import { initialActionState } from "@/lib/validation";

/** New project enquiry. Clients enter only the site; partners and admins enter the client's contact too. */
export function NewProjectForm({
  forClient,
  defaultArea,
  product,
  defaultPhone,
}: {
  /** True when a partner or admin opens the project for a client. */
  forClient: boolean;
  defaultArea?: string;
  product?: { slug: string; name: string } | null;
  defaultPhone?: string | null;
}) {
  const [state, action] = useFormAction(createProjectAction);
  const e = state.fieldErrors ?? {};
  return (
    <Form state={state} action={action} className="space-y-5">
      {product && <input type="hidden" name="productSlug" value={product.slug} />}
      {product && (
        <p className="rounded-xl bg-brand-tint px-4 py-3 text-sm text-ink">
          Solution: <span className="font-semibold">{product.name}</span>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project title" name="title" errors={e.title} hint="For example: CCTV for our warehouse" className="sm:col-span-2">
          {(p) => <Input {...p} required maxLength={120} />}
        </Field>
        <Field label="Solution area" name="area" errors={e.area}>
          {(p) => (
            <Select {...p} defaultValue={defaultArea ?? ""} required>
              <option value="" disabled>Choose…</option>
              {SOLUTION_AREAS.map((a) => <option key={a.slug} value={a.slug}>{a.label}</option>)}
            </Select>
          )}
        </Field>
        <Field label="City" name="city" errors={e.city}>{(p) => <Input {...p} required autoComplete="address-level2" />}</Field>
        <Field label="Site address" name="siteAddress" errors={e.siteAddress} className="sm:col-span-2">
          {(p) => <Input {...p} required autoComplete="street-address" />}
        </Field>
        <Field label="What do you need?" name="description" errors={e.description} hint="Rooms, devices, users, timelines: anything that helps the survey." className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={4} required maxLength={2000} />}
        </Field>
      </div>

      <fieldset className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold text-ink">{forClient ? "Client contact" : "How we reach you"}</legend>
        {forClient && (
          <>
            <Field label="Contact name" name="contactName" errors={e.contactName}>{(p) => <Input {...p} required />}</Field>
            <Field label="Contact email" name="contactEmail" errors={e.contactEmail} hint="The client signs in with this email to accept the quotation and sign off.">
              {(p) => <Input {...p} type="email" required />}
            </Field>
          </>
        )}
        <Field label="Phone" name="contactPhone" errors={e.contactPhone}>{(p) => <Input {...p} type="tel" required defaultValue={defaultPhone ?? undefined} autoComplete="tel" />}</Field>
        <Field label="Company" name="companyName" errors={e.companyName} optional>{(p) => <Input {...p} autoComplete="organization" />}</Field>
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">{forClient ? "Open project" : "Send enquiry"}</SubmitButton>
    </Form>
  );
}

/** A form that performs one project step and shows the result inline. */
export function StepForm({
  projectId,
  step,
  label,
  children,
  variant,
  confirm,
}: {
  projectId: string;
  step: ProjectAction;
  label: string;
  children?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  confirm?: string;
}) {
  const [state, action] = useActionState(projectStepAction, initialActionState);
  return (
    <form
      action={action}
      className="space-y-3"
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="step" value={step} />
      {children}
      <FormMessage state={state} />
      <SubmitButton variant={variant} pendingLabel="Saving…">{label}</SubmitButton>
    </form>
  );
}

interface Line {
  key: number;
  description: string;
  amount: string;
}

/** Quotation lines with a running total, sent as repeated fields. */
export function QuoteLines({ initial }: { initial?: { description: string; amount: number }[] }) {
  const [lines, setLines] = useState<Line[]>(() =>
    initial?.length
      ? initial.map((l, i) => ({ key: i, description: l.description, amount: String(l.amount / 100) }))
      : [
          { key: 0, description: "Products and hardware", amount: "" },
          { key: 1, description: "Installation", amount: "" },
        ],
  );
  const total = lines.reduce((t, l) => t + (Number(l.amount.replace(/[,₹\s]/g, "")) || 0), 0);
  const update = (key: number, patch: Partial<Line>) => setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      {lines.map((line, i) => (
        <div key={line.key} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={`line-d-${line.key}`}>Line {i + 1} description</label>
            <Input id={`line-d-${line.key}`} name="lineDescription" value={line.description} onChange={(e) => update(line.key, { description: e.target.value })} placeholder="Description" maxLength={200} />
          </div>
          <div className="w-36">
            <label className="sr-only" htmlFor={`line-a-${line.key}`}>Line {i + 1} amount in rupees</label>
            <Input id={`line-a-${line.key}`} name="lineAmount" inputMode="decimal" value={line.amount} onChange={(e) => update(line.key, { amount: e.target.value })} placeholder="₹ amount" />
          </div>
          <Button variant="ghost" size="sm" aria-label={`Remove line ${i + 1}`} onClick={() => setLines((all) => all.filter((l) => l.key !== line.key))} disabled={lines.length === 1}>
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      ))}
      <div className="flex items-center justify-between pt-1">
        <Button variant="secondary" size="sm" onClick={() => setLines((all) => [...all, { key: Math.max(0, ...all.map((l) => l.key)) + 1, description: "", amount: "" }])}>
          <Plus className="size-4" aria-hidden /> Add line
        </Button>
        <p className="text-sm">
          Total <span className="font-semibold">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(total)}</span>
        </p>
      </div>
    </div>
  );
}
