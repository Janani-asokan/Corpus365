import { ProductIcon } from "@/components/ui/product-icon";
import { cn } from "@/lib/cn";

type Variant = "dashboard" | "calendar" | "ledger" | "pos" | "people" | "board" | "campaign" | "code";

const VARIANT_FOR_CATEGORY: Record<string, Variant> = {
  "business-erp": "dashboard",
  "accounting-finance": "ledger",
  education: "calendar",
  healthcare: "calendar",
  "fitness-wellness": "calendar",
  "retail-pos": "pos",
  "human-resources": "people",
  productivity: "board",
  marketing: "campaign",
  "developer-tools": "code",
};

const HARDWARE_ICON: Record<string, string> = {
  printers: "printer",
  scanners: "scan-barcode",
  attendance: "fingerprint",
  pos: "monitor",
  computers: "laptop",
};

/**
 * An abstract interface illustration for listings without uploaded screenshots.
 * Purely decorative (no fake data or names), drawn in the brand palette.
 */
export function AppPreview({ category, type, name, className }: { category: string; type: "app" | "hardware"; name?: string; className?: string }) {
  if (type === "hardware") {
    return (
      <div aria-hidden className={cn("grid size-full place-items-center bg-gradient-to-br from-paper to-brand-tint", className)}>
        <ProductIcon icon={HARDWARE_ICON[category] ?? "package"} type="hardware" size="lg" className="shadow-[var(--shadow-card)]" />
      </div>
    );
  }
  const variant = VARIANT_FOR_CATEGORY[category] ?? "dashboard";
  return (
    <div aria-hidden className={cn("flex size-full flex-col bg-paper p-3", className)}>
      <Window title={name}>
        <Body variant={variant} />
      </Window>
    </div>
  );
}

export function Window({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm", className)}>
      <div className="flex items-center gap-1.5 border-b border-line px-2.5 py-1.5">
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        <span className="size-1.5 rounded-full bg-line-strong" />
        {title && <span className="ml-2 truncate text-[9px] font-medium text-ink-muted">{title}</span>}
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[18%] shrink-0 flex-col gap-1.5 bg-ink p-2 sm:flex">
          <span className="h-1.5 w-3/4 rounded bg-white/70" />
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("h-1.5 rounded", i === 0 ? "w-full bg-brand-light" : "w-2/3 bg-white/25")} />
          ))}
        </div>
        <div className="min-w-0 flex-1 p-2.5">{children}</div>
      </div>
    </div>
  );
}

const bar = (h: number, i: number, highlight = false) => (
  <span key={i} className={cn("w-full rounded-sm", highlight ? "bg-brand" : "bg-ink/15")} style={{ height: `${h}%` }} />
);

function Body({ variant }: { variant: Variant }) {
  switch (variant) {
    case "dashboard":
      return (
        <div className="flex h-full flex-col gap-2">
          <div className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded border border-line p-1.5">
                <span className="block h-1 w-1/2 rounded bg-ink/20" />
                <span className={cn("mt-1 block h-2 w-3/4 rounded", i === 0 ? "bg-brand" : "bg-ink/70")} />
              </div>
            ))}
          </div>
          <div className="flex flex-1 items-end gap-1 rounded border border-line p-1.5">{[40, 65, 50, 80, 60, 90, 72].map((h, i) => bar(h, i, i === 5))}</div>
        </div>
      );
    case "calendar":
      return (
        <div className="grid h-full grid-cols-5 grid-rows-4 gap-1">
          {Array.from({ length: 20 }, (_, i) => (
            <div key={i} className={cn("rounded border border-line p-0.5", [3, 8, 14].includes(i) && "border-brand/40 bg-brand-tint")}>
              {[3, 8, 14].includes(i) && <span className="block h-1 w-3/4 rounded bg-brand" />}
              {[6, 11, 17].includes(i) && <span className="block h-1 w-2/3 rounded bg-ink/40" />}
            </div>
          ))}
        </div>
      );
    case "ledger":
      return (
        <div className="flex h-full flex-col gap-1">
          <div className="flex items-center justify-between rounded bg-paper px-1.5 py-1">
            <span className="h-1.5 w-1/3 rounded bg-ink/60" />
            <span className="h-1.5 w-1/5 rounded bg-brand" />
          </div>
          {[70, 55, 85, 40, 65].map((w, i) => (
            <div key={i} className="flex items-center justify-between border-b border-line py-1">
              <span className="h-1 rounded bg-ink/25" style={{ width: `${w / 2}%` }} />
              <span className={cn("h-1 w-1/6 rounded", i % 2 ? "bg-ink/40" : "bg-brand/70")} />
            </div>
          ))}
        </div>
      );
    case "pos":
      return (
        <div className="grid h-full grid-cols-[1.3fr_1fr] gap-2">
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className={cn("rounded", i === 4 ? "bg-brand/80" : "bg-paper")} />
            ))}
          </div>
          <div className="flex flex-col gap-1 rounded border border-line p-1">
            {[0, 1, 2].map((i) => <span key={i} className="h-1 w-full rounded bg-ink/20" />)}
            <span className="mt-auto h-2.5 rounded bg-ink" />
          </div>
        </div>
      );
    case "people":
      return (
        <div className="flex h-full flex-col gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span className={cn("size-3 shrink-0 rounded-full", i === 1 ? "bg-brand" : "bg-ink/25")} />
              <span className="h-1 flex-1 rounded bg-ink/20" />
              <span className={cn("h-1.5 w-6 rounded-full", i === 2 ? "bg-warning/60" : "bg-brand/50")} />
            </div>
          ))}
        </div>
      );
    case "board":
      return (
        <div className="grid h-full grid-cols-3 gap-1.5">
          {[3, 2, 1].map((n, c) => (
            <div key={c} className="flex flex-col gap-1 rounded bg-paper p-1">
              {Array.from({ length: n }, (_, i) => (
                <span key={i} className={cn("h-3 rounded border border-line bg-white", c === 2 && "border-brand/50")} />
              ))}
            </div>
          ))}
        </div>
      );
    case "campaign":
      return (
        <div className="flex h-full flex-col gap-2">
          <svg viewBox="0 0 100 40" className="h-2/3 w-full" preserveAspectRatio="none">
            <polyline points="0,35 15,30 30,32 45,22 60,24 75,12 100,6" fill="none" stroke="#15966A" strokeWidth="2.5" />
            <polyline points="0,38 20,36 40,33 60,31 80,28 100,25" fill="none" stroke="#142D4E" strokeOpacity=".25" strokeWidth="2" />
          </svg>
          <div className="grid grid-cols-2 gap-1">
            <span className="h-2 rounded bg-brand-tint" />
            <span className="h-2 rounded bg-paper" />
          </div>
        </div>
      );
    case "code":
      return (
        <div className="flex h-full flex-col gap-1 rounded bg-ink p-1.5">
          {[60, 80, 45, 70, 30].map((w, i) => (
            <span key={i} className={cn("h-1 rounded", i === 1 ? "bg-brand-light" : "bg-white/35")} style={{ width: `${w}%`, marginLeft: `${(i % 3) * 8}%` }} />
          ))}
        </div>
      );
  }
}
