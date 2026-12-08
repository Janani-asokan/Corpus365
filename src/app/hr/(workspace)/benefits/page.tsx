import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { todayIn } from "@/domain/hr";
import { benefitClaimAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { RequestsView } from "@/components/hr/requests-view";
import { PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Benefits" };

export default async function BenefitsPage() {
  const ctx = await requireHr();
  return (
    <>
      <PageTitle title="Benefits" description="Claim reimbursements. Keep the original bill; upload a copy under Files if HR asks for it." />
      <RequestsView
        ctx={ctx}
        kind="benefit"
        form={
          <Panel title="New claim" className="xl:self-start">
            <HrForm
              action={benefitClaimAction}
              submitLabel="Submit claim"
              fields={[
                { name: "title", label: "Description", placeholder: "Broadband bill, November" },
                { name: "category", label: "Category", type: "select", defaultValue: "Internet", options: ["Medical", "Internet", "Fuel", "Meals", "Learning", "Other"].map((c) => ({ value: c, label: c })) },
                { name: "billDate", label: "Bill date", type: "date", defaultValue: todayIn() },
                { name: "amount", label: "Amount (₹)", placeholder: "999" },
              ]}
            />
          </Panel>
        }
      />
    </>
  );
}
