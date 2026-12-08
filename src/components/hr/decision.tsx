"use client";

import { useActionState } from "react";
import { Check, X } from "lucide-react";
import { initialActionState, type ActionState } from "@/lib/validation";
import { cn } from "@/lib/cn";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/** Approve / reject pair for any pending request. */
export function Decision({ action, id }: { action: Action; id: string }) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <button name="decision" value="approve" disabled={pending} className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-3 text-xs font-medium text-white hover:bg-brand-hover disabled:opacity-60">
          <Check className="size-3.5" aria-hidden /> Approve
        </button>
        <button name="decision" value="reject" disabled={pending} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong px-3 text-xs font-medium text-ink hover:bg-paper disabled:opacity-60">
          <X className="size-3.5" aria-hidden /> Reject
        </button>
      </div>
      {state.message && !state.ok && <p className="text-xs text-danger">{state.message}</p>}
    </form>
  );
}

/** A small one-click button posting hidden values (status changes, deletes). */
export function MiniAction({
  action,
  values,
  label,
  tone = "ghost",
  confirm,
  className,
}: {
  action: Action;
  values: Record<string, string>;
  label: React.ReactNode;
  tone?: "ghost" | "primary" | "danger" | "plain";
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className={cn("inline-flex flex-col", className)} onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button
        disabled={pending}
        className={cn(
          "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap disabled:opacity-60",
          tone === "primary" && "bg-brand text-white hover:bg-brand-hover",
          tone === "ghost" && "border border-line-strong text-ink hover:bg-paper",
          tone === "danger" && "text-danger hover:bg-danger-tint",
          tone === "plain" && "h-auto w-full justify-start px-2 py-1.5 text-sm font-normal hover:bg-paper",
        )}
      >
        {label}
      </button>
      {state.message && !state.ok && <span className="mt-1 text-xs text-danger">{state.message}</span>}
    </form>
  );
}
