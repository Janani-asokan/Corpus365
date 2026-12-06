import { requireUser } from "@/server/auth/guards";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["developer"], "/developer");
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
