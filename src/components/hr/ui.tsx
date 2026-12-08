import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/domain/hr";
import { Badge, type Tone } from "@/components/ui/badge";
import { humanize } from "@/lib/format";

const PALETTE = ["#2563eb", "#0e9f6e", "#7c3aed", "#ea580c", "#db2777", "#0891b2", "#ca8a04", "#4f46e5"];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" | "xl" }) {
  const color = PALETTE[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];
  const sizes = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-lg", xl: "size-20 text-2xl" };
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full font-medium text-white", sizes[size])} style={{ backgroundColor: color }}>
      {initials(name)}
    </span>
  );
}

/** White panel with a title row; the basic HR building block. */
export function Panel({ title, action, children, className, padded = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-xl border border-line bg-white shadow-[0_1px_2px_rgb(16_36_63/0.04)]", className)}>
      {(title || action) && (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-5 py-3">
          {title && <h2 className="text-[15px] font-medium text-ink">{title}</h2>}
          {action}
        </div>
      )}
      <div className={cn(padded && "p-5")}>{children}</div>
    </section>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-medium text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES: Record<string, Tone> = {
  pending: "warning", approved: "success", rejected: "danger", cancelled: "neutral",
  open: "warning", in_progress: "info", done: "success", active: "success", completed: "neutral", exited: "neutral",
  offer_sent: "info", offer_accepted: "brand", joined: "success", withdrawn: "neutral",
  present: "success", absent: "danger", leave: "info", holiday: "brand", weekend: "neutral", upcoming: "neutral",
};

export function HrStatus({ status, label }: { status: string; label?: string }) {
  return <Badge tone={TONES[status] ?? "neutral"}>{label ?? humanize(status)}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-ink-muted">{children}</p>;
}

export function Progress({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-paper", className)} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function KeyValue({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs font-medium tracking-wide text-ink-muted uppercase">{k}</dt>
          <dd className="mt-1 truncate text-sm text-ink">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-medium text-ink tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
