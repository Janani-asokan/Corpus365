import Link from "next/link";
import { cn } from "@/lib/cn";

/** CORPUS365 wordmark: Deep Navy + Emerald (white + emerald tint on dark backgrounds). */
export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label="Corpus365 home">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill={tone === "dark" ? "#142D4E" : "#FFFFFF"} />
        <path d="M21.5 11.2A7 7 0 1 0 21.5 20.8" fill="none" stroke="#15966A" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="21.8" cy="16" r="2" fill={tone === "dark" ? "#FFFFFF" : "#142D4E"} />
      </svg>
      <span className={cn("text-[1.05rem] font-bold tracking-[0.08em]", tone === "dark" ? "text-ink" : "text-white")}>
        CORPUS<span className={tone === "dark" ? "text-brand" : "text-brand-light"}>365</span>
      </span>
    </Link>
  );
}
