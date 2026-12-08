"use client";

import { useActionState } from "react";
import { initialActionState } from "@/lib/validation";
import { keyResultProgressAction } from "@/server/actions/hr.actions";

export function KrProgress({ id, current, unit }: { id: string; current: number; unit: string }) {
  const [state, action, pending] = useActionState(keyResultProgressAction, initialActionState);
  return (
    <form action={action} className="flex items-center gap-1.5">
      <input type="hidden" name="id" value={id} />
      <input name="current" type="number" min={0} defaultValue={current} aria-label="Current value" className="h-8 w-20 rounded-md border border-line-strong px-2 text-sm tabular-nums" />
      <span className="text-xs text-ink-muted">{unit}</span>
      <button disabled={pending} className="h-8 rounded-md border border-line-strong px-2 text-xs font-medium hover:bg-paper disabled:opacity-60">Update</button>
      {state.message && !state.ok && <span className="text-xs text-danger">{state.message}</span>}
    </form>
  );
}
