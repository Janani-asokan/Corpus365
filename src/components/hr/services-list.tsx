"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import type { HrService } from "@/content/hr-services";
import { ServiceIcon } from "./service-icon";

/** "More Services": a searchable list of every service. */
export function ServicesList({ services }: { services: HrService[] }) {
  const [q, setQ] = useState("");
  const shown = services.filter((s) => `${s.title} ${s.description}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
      <div className="border-b border-line p-4">
        <label className="relative block">
          <span className="sr-only">Search services</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services" className="h-10 w-full rounded-lg border border-line-strong pr-3 pl-9 text-sm focus:border-ink focus:outline-none" />
        </label>
      </div>
      <ul className="divide-y divide-line">
        {shown.map((s) => (
          <li key={s.key}>
            <Link href={s.href} className="flex items-center gap-3 px-5 py-3 hover:bg-paper">
              <ServiceIcon name={s.key} color={s.color} size="sm" />
              <span className="min-w-0"><span className="block text-sm font-medium text-ink">{s.title}</span><span className="block truncate text-xs text-ink-muted">{s.description}</span></span>
            </Link>
          </li>
        ))}
        {shown.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink-muted">No service matches “{q}”.</li>}
      </ul>
    </div>
  );
}
