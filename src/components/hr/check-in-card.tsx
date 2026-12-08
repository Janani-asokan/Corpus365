"use client";

import { useActionState, useEffect, useState } from "react";
import { LogIn, LogOut } from "lucide-react";
import { initialActionState } from "@/lib/validation";
import { checkInAction, checkOutAction } from "@/server/actions/hr.actions";
import { cn } from "@/lib/cn";

function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Live check-in timer with the Check-in / Check-out button. */
export function CheckInCard({ checkIn, checkOut }: { checkIn: string | null; checkOut: string | null }) {
  const [now, setNow] = useState<number | null>(null);
  const [inState, doIn, inPending] = useActionState(checkInAction, initialActionState);
  const [outState, doOut, outPending] = useActionState(checkOutAction, initialActionState);
  useEffect(() => {
    setNow(Date.now());
    if (!checkIn || checkOut) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [checkIn, checkOut]);

  const elapsed = checkIn && now ? (checkOut ? Date.parse(checkOut) : now) - Date.parse(checkIn) : 0;
  const status = !checkIn ? "Not checked in" : checkOut ? "Checked out" : "Checked in";
  const error = (!inState.ok && inState.message) || (!outState.ok && outState.message);

  return (
    <div className="text-center">
      <p className={cn("text-sm font-medium", !checkIn ? "text-ink-muted" : checkOut ? "text-ink-soft" : "text-brand")}>{status}</p>
      <p className="mt-1 font-mono text-[28px] font-medium tracking-wider text-ink tabular-nums" aria-live="off">{clock(elapsed)}</p>
      {!checkIn ? (
        <form action={doIn} className="mt-3">
          <button disabled={inPending} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60">
            <LogIn className="size-4" aria-hidden /> Check-in
          </button>
        </form>
      ) : !checkOut ? (
        <form action={doOut} className="mt-3">
          <button disabled={outPending} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-danger px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
            <LogOut className="size-4" aria-hidden /> Check-out
          </button>
        </form>
      ) : (
        <p className="mt-3 rounded-lg bg-paper py-2.5 text-sm text-ink-muted">See you tomorrow</p>
      )}
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
