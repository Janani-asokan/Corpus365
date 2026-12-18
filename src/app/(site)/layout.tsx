import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CompareTray } from "@/components/marketplace/compare";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";

// Pages here read the catalogue and the signed-in user, so they render per request
// (the production image is built without a database).
export const dynamic = "force-dynamic";

/** Public website chrome: marketing header, footer and the compare tray. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <CompareTray />
      <RevealOnScroll />
    </>
  );
}
