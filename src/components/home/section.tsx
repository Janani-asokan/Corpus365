import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Standard page section: consistent rhythm, optional grey band. */
export function Section({ id, tone = "white", className, children }: { id?: string; tone?: "white" | "grey" | "navy"; className?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className={cn(
        "section",
        tone === "grey" && "bg-paper",
        tone === "navy" && "bg-ink text-white/80 [&_h2]:text-white [&_h3]:text-white",
        className,
      )}
    >
      <div className="container-page">{children}</div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, lead, align = "left", action }: { eyebrow?: string; title: string; lead?: ReactNode; align?: "left" | "center"; action?: ReactNode }) {
  return (
    <div data-reveal className={cn("mb-10 flex flex-wrap items-end justify-between gap-4", align === "center" && "flex-col items-center text-center")}>
      <div className={cn(align === "center" && "mx-auto")}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
        {lead && <p className={cn("section-lead", align === "center" && "mx-auto")}>{lead}</p>}
      </div>
      {action}
    </div>
  );
}
