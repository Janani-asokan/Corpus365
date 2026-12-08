import { CheckCircle2, Circle } from "lucide-react";
import type { ChecklistItem } from "@/server/db/schema";
import type { ActionState } from "@/lib/validation";
import { MiniAction } from "./decision";
import { Progress } from "./ui";

/** Tick-off checklist; each item is a one-click toggle. */
export function Checklist({ id, items, action, readOnly }: { id: string; items: ChecklistItem[]; action: (s: ActionState, f: FormData) => Promise<ActionState>; readOnly?: boolean }) {
  const done = items.filter((i) => i.done).length;
  return (
    <div>
      <div className="mb-2 flex items-center gap-3"><Progress value={(done / Math.max(1, items.length)) * 100} /><span className="shrink-0 text-xs text-ink-muted tabular-nums">{done}/{items.length}</span></div>
      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={index}>
            {readOnly ? (
              <span className="flex items-center gap-2 text-sm text-ink-soft">{item.done ? <CheckCircle2 className="size-4 text-brand" /> : <Circle className="size-4 text-ink-muted" />}{item.item}</span>
            ) : (
              <MiniAction
                action={action}
                values={{ id, index: String(index) }}
                className="w-full"
                tone="plain"
                label={<span className={`flex w-full items-center gap-2 text-left ${item.done ? "text-ink-muted line-through" : "text-ink"}`}>{item.done ? <CheckCircle2 className="size-4 shrink-0 text-brand" /> : <Circle className="size-4 shrink-0 text-ink-muted" />}{item.item}</span>}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
