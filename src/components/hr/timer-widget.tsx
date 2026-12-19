"use client";

import { useActionState, useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { initialActionState } from "@/lib/validation";
import { startTimerAction, stopTimerAction } from "@/server/actions/hr.actions";

function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

/** "Log Time" timer: pick a job, start, stop; the minutes become a time log. */
export function TimerWidget({ running, jobs }: { running: { startedAt: string; label: string } | null; jobs: { value: string; label: string }[] }) {
  const [now, setNow] = useState<number | null>(null);
  const [startState, start, starting] = useActionState(startTimerAction, initialActionState);
  const [stopState, stop, stopping] = useActionState(stopTimerAction, initialActionState);
  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  const error = (!startState.ok && startState.message) || (!stopState.ok && stopState.message);

  if (running) {
    return (
      <form action={stop} className="flex flex-col gap-3 rounded-xl border border-brand/40 bg-brand-tint p-4 sm:flex-row sm:items-center">
        <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" /><span className="relative inline-flex size-3 rounded-full bg-brand" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{running.label}</p>
          <p className="text-xs text-ink-muted">Timer running</p>
        </div>
        <p className="font-mono text-2xl font-medium text-ink tabular-nums">{now ? clock(now - Date.parse(running.startedAt)) : "00:00:00"}</p>
        <button disabled={stopping} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-danger px-4 text-sm font-medium text-white disabled:opacity-60"><Square className="size-4" aria-hidden /> Stop</button>
        {error && <p className="text-xs text-danger">{error}</p>}
      </form>
    );
  }
  return (
    <form action={start} className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface shadow-card p-4 lg:flex-row lg:items-center">
      <select name="jobId" aria-label="Job" className="h-10 rounded-lg border border-line-strong px-3 text-sm lg:w-64">
        <option value="">No job (general work)</option>
        {jobs.map((j) => <option key={j.value} value={j.value}>{j.label}</option>)}
      </select>
      <input name="description" placeholder="What are you working on?" aria-label="Description" className="h-10 min-w-0 flex-1 rounded-lg border border-line-strong px-3 text-sm" />
      <label className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" name="billable" defaultChecked className="size-4 accent-brand" /> Billable</label>
      <button disabled={starting} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60"><Play className="size-4" aria-hidden /> Start timer</button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </form>
  );
}
