import { SiteHeader } from "@/components/layout/site-header";

/** Signed-in area chrome. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 bg-paper">
        {children}
      </main>
    </>
  );
}
