"use client";

import { addEmployeeAction, updateEmployeeAction } from "@/server/actions/hr.actions";
import { HrForm } from "./hr-form";

type Option = { value: string; label: string };
export type EmployeeDefaults = Partial<Record<"name" | "email" | "phone" | "code" | "departmentId" | "designation" | "managerId" | "shiftId" | "access" | "dateOfJoining" | "dateOfBirth" | "workLocation", string>>;

export function EmployeeForm({ departments, managers, shifts, defaults = {}, employeeId, today }: { departments: Option[]; managers: Option[]; shifts: Option[]; defaults?: EmployeeDefaults; employeeId?: string; today: string }) {
  return (
    <HrForm
      action={employeeId ? updateEmployeeAction : addEmployeeAction}
      hidden={employeeId ? { employeeId } : undefined}
      submitLabel={employeeId ? "Save changes" : "Add employee"}
      resetOnSuccess={false}
      columns={2}
      fields={[
        { name: "name", label: "Full name", defaultValue: defaults.name },
        { name: "email", label: "Work email", type: "email", defaultValue: defaults.email, hint: "They sign in to Corpus365 with this email." },
        { name: "designation", label: "Designation", defaultValue: defaults.designation, placeholder: "Sales Executive" },
        { name: "departmentId", label: "Department", type: "select", options: departments, optional: true, defaultValue: defaults.departmentId },
        { name: "managerId", label: "Reporting manager", type: "select", options: managers, optional: true, defaultValue: defaults.managerId },
        { name: "shiftId", label: "Shift", type: "select", options: shifts, optional: true, defaultValue: defaults.shiftId },
        { name: "dateOfJoining", label: "Date of joining", type: "date", defaultValue: defaults.dateOfJoining ?? today },
        { name: "code", label: "Employee code", optional: true, defaultValue: defaults.code, hint: employeeId ? undefined : "Leave blank to number automatically (EMP-002…)." },
        { name: "phone", label: "Mobile", type: "tel", optional: true, defaultValue: defaults.phone },
        { name: "dateOfBirth", label: "Date of birth", type: "date", optional: true, defaultValue: defaults.dateOfBirth },
        { name: "workLocation", label: "Work location", optional: true, defaultValue: defaults.workLocation, placeholder: "Bengaluru" },
        {
          name: "access",
          label: "Access",
          type: "select",
          defaultValue: defaults.access ?? "employee",
          options: [
            { value: "employee", label: "Employee: own data" },
            { value: "manager", label: "Manager: own data and team" },
            { value: "admin", label: "HR administrator: everything" },
          ],
        },
      ]}
    />
  );
}
