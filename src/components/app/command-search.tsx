"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, X } from "lucide-react";
import { globalSearchAction, type SearchHit } from "@/server/actions/support.actions";
import { cn } from "@/lib/cn";

/** Header search box that opens a command palette (Ctrl/⌘+K). */
export function CommandSearch({ placeholder = "Search apps, orders, help…", searchFn = globalSearchAction }: { placeholder?: string; searchFn?: (q: string) => Promise<SearchHit[]> }) {
  const [open, setOpen] = useState(false);
  const [mac, setMac] = useState(false);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-full items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-left text-sm text-ink-muted transition hover:border-ink/30"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate">{placeholder}</span>
        <kbd className="hidden rounded border border-line bg-paper px-1.5 py-0.5 font-sans text-[11px] text-ink-muted sm:inline">{mac ? "⌘ K" : "Ctrl K"}</kbd>
      </button>
      {open && <Palette onClose={() => setOpen(false)} placeholder={placeholder} searchFn={searchFn} />}
    </>
  );
}

function Palette({ onClose, placeholder, searchFn }: { onClose: () => void; placeholder: string; searchFn: (q: string) => Promise<SearchHit[]> }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const latest = useRef("");

  useEffect(() => {
    const q = query.trim();
    latest.current = q;
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(() => {
      startTransition(async () => {
        const result = await searchFn(q);
        if (latest.current === q) {
          setHits(result);
          setActive(0);
        }
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [query, searchFn]);

  const groups = useMemo(() => {
    const map = new Map<string, { hit: SearchHit; index: number }[]>();
    hits.forEach((hit, index) => map.set(hit.group, [...(map.get(hit.group) ?? []), { hit, index }]));
    return [...map.entries()];
  }, [hits]);

  const go = (hit: SearchHit | undefined) => {
    if (!hit) return;
    onClose();
    router.push(hit.href);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/40 p-4 pt-[10vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search" className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-ink-muted" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === "Enter") go(hits[active]);
            }}
            placeholder={placeholder}
            aria-label="Search"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls="search-results"
            className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-paper"><X className="size-4" /></button>
        </div>
        <div id="search-results" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {query.trim().length < 2 ? (
            <p className="px-3 py-6 text-center text-sm text-ink-muted">Type at least two letters. Use ↑ ↓ and Enter.</p>
          ) : hits.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-ink-muted">{pending ? "Searching…" : `Nothing found for “${query.trim()}”.`}</p>
          ) : (
            groups.map(([group, items]) => (
              <div key={group} className="py-1">
                <p className="px-3 py-1.5 text-[11px] font-medium tracking-wide text-ink-muted uppercase">{group}</p>
                {items.map(({ hit, index }) => (
                  <button
                    key={`${hit.href}-${index}`}
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(hit)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", index === active && "bg-brand-tint")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{hit.title}</span>
                      {hit.subtitle && <span className="block truncate text-xs text-ink-muted">{hit.subtitle}</span>}
                    </span>
                    {index === active && <CornerDownLeft className="size-4 text-brand" aria-hidden />}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
