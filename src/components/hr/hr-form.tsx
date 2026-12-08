"use client";

import { useEffect, useRef } from "react";
import type { ActionState } from "@/lib/validation";
import { cn } from "@/lib/cn";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export type HrField = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "time" | "number" | "textarea" | "select" | "checkbox" | "file";
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  optional?: boolean;
  defaultValue?: string;
  /** Span both columns in a two-column form. */
  wide?: boolean;
  accept?: string;
};

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/**
 * Every HR data-entry form: fields described as data, validation errors
 * shown under each field, values kept after a failed submit, reset on success.
 */
export function HrForm({
  action,
  fields,
  submitLabel,
  hidden,
  columns = 1,
  resetOnSuccess = true,
  className,
}: {
  action: Action;
  fields: HrField[];
  submitLabel: string;
  hidden?: Record<string, string>;
  columns?: 1 | 2;
  resetOnSuccess?: boolean;
  className?: string;
}) {
  const [state, formAction] = useFormAction(action);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <Form ref={ref} state={state} action={formAction} className={cn("space-y-4", className)}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className={cn("grid gap-4", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((f) => {
          if (f.type === "checkbox") {
            return (
              <label key={f.name} className={cn("flex items-center gap-2.5 text-sm text-ink", f.wide && "sm:col-span-2")}>
                <input type="checkbox" name={f.name} defaultChecked={f.defaultValue === "on"} className="size-4 rounded border-line-strong accent-brand" />
                {f.label}
              </label>
            );
          }
          return (
            <Field key={f.name} label={f.label} name={f.name} optional={f.optional} hint={f.hint} errors={state.fieldErrors?.[f.name]} className={cn(f.wide && "sm:col-span-2")}>
              {(p) =>
                f.type === "textarea" ? (
                  <Textarea {...p} placeholder={f.placeholder} defaultValue={f.defaultValue} />
                ) : f.type === "select" ? (
                  <Select {...p} defaultValue={f.defaultValue ?? ""}>
                    {f.optional || !f.defaultValue ? <option value="">{f.optional ? "None" : "Choose…"}</option> : null}
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                ) : f.type === "file" ? (
                  <input {...p} type="file" accept={f.accept} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-tint file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand" />
                ) : (
                  <Input {...p} type={f.type ?? "text"} placeholder={f.placeholder} defaultValue={f.defaultValue} />
                )
              }
            </Field>
          );
        })}
      </div>
      <FormMessage state={state} />
      <SubmitButton>{submitLabel}</SubmitButton>
    </Form>
  );
}
