import type { ReactNode } from "react";

/**
 * The one metric tile used across every dashboard (admin, partner, publisher,
 * customer and HR): flame stripe, optional icon chip, big number, hint.
 */
export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div data-reveal className="lift-3d relative min-w-0 overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-card">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#d82602,#febf12)]" />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        {icon && <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand [&_svg]:size-4" aria-hidden>{icon}</span>}
      </div>
      <p className="mt-1 text-[1.75rem] leading-tight font-semibold text-ink tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
