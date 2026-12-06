import { formatDate } from "@/lib/format";

/** Accessible 30-day bar chart of application views (pure SVG, server-rendered). */
export function ViewsChart({ daily }: { daily: { day: string; views: number }[] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  const total = daily.reduce((n, d) => n + d.views, 0);
  return (
    <figure>
      <div className="flex h-40 items-end gap-1" role="img" aria-label={`Application views over the last 30 days: ${total} in total`}>
        {daily.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <span className="w-full rounded-t-sm bg-brand/80 transition group-hover:bg-brand" style={{ height: `${Math.max(2, (d.views / max) * 100)}%`, opacity: d.views ? 1 : 0.25 }} />
            <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 text-[10px] whitespace-nowrap text-white group-hover:block">
              {formatDate(new Date(d.day))}: {d.views}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs"><span>{formatDate(new Date(daily[0]!.day))}</span><span>Today</span></figcaption>
    </figure>
  );
}
