"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export function ScreenshotGallery({ shots, name }: { shots: { id: string; url: string; caption: string | null }[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = shots[active];
  if (!current) return null;
  return (
    <div>
      <figure className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current.url} alt={current.caption ?? `${name} screenshot ${active + 1}`} className="aspect-[16/10] w-full object-contain" />
        {current.caption && <figcaption className="border-t border-line bg-white px-4 py-2 text-sm">{current.caption}</figcaption>}
      </figure>
      {shots.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {shots.map((s, i) => (
            <button key={s.id} type="button" onClick={() => setActive(i)} aria-label={`Show screenshot ${i + 1}`} aria-current={i === active} className={cn("shrink-0 overflow-hidden rounded-lg border-2", i === active ? "border-brand" : "border-transparent opacity-70 hover:opacity-100")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.url} alt="" className="h-16 w-28 object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
