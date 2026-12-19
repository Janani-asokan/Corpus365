import { formatDate } from "@/lib/format";

/** Accessible 30-day bar chart of application views (pure SVG, server-rendered). */
export function ViewsChart({ daily }: { daily: { day: string; views: number }[] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  const total = daily.reduce((n, d) => n + d.views, 0);
  return (
    <figure>
      <div className="relative flex h-40 items-end gap-1 bg-[repeating-linear-gradient(to_top,var(--color-line)_0,var(--color-line)_1px,transparent_1px,transparent_25%)] px-0.5" role="img" aria-label={`Application views over the last 30 days: ${total} in total`}>
        {daily.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <span className="w-full rounded-t-[3px] bg-[linear-gradient(to_top,#d82602,#ff7a3d_60%,#febf12)] transition group-hover:brightness-110" style={{ height: `${Math.max(2, (d.views / max) * 100)}%`, opacity: d.views ? 1 : 0.2 }} />
            <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 text-[10px] whitespace-nowrap text-white group-hover:block">
              {formatDate(new Date(d.day))}: {d.views}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-muted"><span>{formatDate(new Date(daily[0]!.day))}</span><span>Today</span></figcaption>
    </figure>
  );
}
