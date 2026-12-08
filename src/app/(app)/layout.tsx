import { AppHeader } from "@/components/app/app-header";

/** Signed-in work areas: app header with search and Support Hub. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <main id="main" className="flex-1 bg-paper">
        {children}
      </main>
    </>
  );
}
