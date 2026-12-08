import type { Metadata } from "next";
import { requireHr } from "@/server/hr/context";
import { todayIn } from "@/domain/hr";
import { travelRequestAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { RequestsView } from "@/components/hr/requests-view";
import { PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Travel" };

export default async function TravelPage() {
  const ctx = await requireHr();
  const today = todayIn();
  return (
    <>
      <PageTitle title="Travel" description="Request approval before booking business travel." />
      <RequestsView
        ctx={ctx}
        kind="travel"
        form={
          <Panel title="New travel request" className="xl:self-start">
            <HrForm
              action={travelRequestAction}
              submitLabel="Send for approval"
              columns={2}
              fields={[
                { name: "title", label: "Purpose", placeholder: "Client meeting with Mehta Clinic", wide: true },
                { name: "from", label: "From", placeholder: "Bengaluru" },
                { name: "to", label: "To", placeholder: "Chennai" },
                { name: "departDate", label: "Departure", type: "date", defaultValue: today },
                { name: "returnDate", label: "Return", type: "date", defaultValue: today },
                { name: "amount", label: "Estimated cost (₹)", optional: true, wide: true, placeholder: "4500" },
              ]}
            />
          </Panel>
        }
      />
    </>
  );
}
