"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Makes every `[data-reveal]` element rise into place as it scrolls into view.
 * Mounted once per layout; re-scans after client-side navigation. Elements are
 * hidden only after this runs (`.reveal-ready`), so nothing is lost without JS.
 */
export function RevealOnScroll() {
  const pathname = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    // Anything already on screen shows at once, so the first view never flashes empty.
    for (const el of document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-shown])")) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.setAttribute("data-shown", "");
      else observer.observe(el);
    }
    document.documentElement.classList.add("reveal-ready");
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}
