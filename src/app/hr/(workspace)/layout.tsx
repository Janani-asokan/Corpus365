import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { pendingApprovalCount } from "@/server/hr/approvals";
import { HrHeader } from "@/components/hr/hr-header";
import { HrRail } from "@/components/hr/hr-rail";

export const metadata: Metadata = {
  title: { default: "Corpus365 HR", template: "%s · Corpus365 HR" },
  robots: { index: false, follow: false },
};

export default async function HrWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireHr();
  const approvals = await pendingApprovalCount(ctx);
  return (
    <div className="min-h-dvh bg-[#f4f6f9] bg-[radial-gradient(60%_40%_at_100%_0%,rgb(216_38_2/0.05),transparent_70%),radial-gradient(50%_40%_at_0%_100%,rgb(254_191_18/0.05),transparent_70%)] bg-fixed">
      <HrHeader ctx={ctx} approvals={approvals} />
      <HrRail isAdmin={ctx.isAdmin} />
      <main id="main" className="lg:pl-[88px]">
        <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
