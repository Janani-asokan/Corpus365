"use client";

import { createOrgAction } from "@/server/actions/hr.actions";
import { HrForm } from "./hr-form";

export function SetupForm() {
  return (
    <HrForm
      action={createOrgAction}
      submitLabel="Create organisation"
      resetOnSuccess={false}
      fields={[
        { name: "name", label: "Organisation name", placeholder: "Acme Traders Pvt Ltd" },
        { name: "gstin", label: "GSTIN", optional: true, placeholder: "29ABCDE1234F1Z5" },
        { name: "designation", label: "Your job title", placeholder: "HR Manager" },
        { name: "saturdaysOff", label: "Saturdays are weekly offs (Sundays always are)", type: "checkbox", defaultValue: "on" },
      ]}
    />
  );
}
