import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/domain/hr";
import { Badge, type Tone } from "@/components/ui/badge";
import { humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";

const PALETTE = ["#2563eb", "#0e9f6e", "#7c3aed", "#ea580c", "#db2777", "#0891b2", "#ca8a04", "#4f46e5"];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" | "xl" }) {
  const color = PALETTE[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];
  const sizes = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-lg", xl: "size-20 text-2xl" };
  return (
    <span aria-hidden className={cn("avatar-3d grid shrink-0 place-items-center rounded-full font-medium text-white", sizes[size])} style={{ backgroundColor: color }}>
      {initials(name)}
    </span>
  );
}

/** White panel with a title row; the basic HR building block. */
export function Panel({ title, action, children, className, padded = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; padded?: boolean }) {
  return (
    <section data-reveal className={cn("min-w-0 rounded-[var(--radius-card)] border border-line bg-surface shadow-card", className)}>
      {(title || action) && (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-5 py-3">
          {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      <div className={cn(padded && "p-5")}>{children}</div>
    </section>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return <PageHeader title={title} description={description} actions={actions} className="mb-0" />;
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
      <div className="h-full rounded-full bg-[linear-gradient(90deg,#d82602,#ff7a3d,#febf12)] shadow-[0_0_10px_rgb(254_191_18/0.5)]" style={{ width: `${pct}%` }} />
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
  return <Stat label={label} value={value} hint={hint} />;
}
