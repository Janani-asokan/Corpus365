import { HrTabs } from "./hr-tabs";

export const LeaveTabs = () => <HrTabs tabs={[{ href: "/hr/leave", label: "Leave Summary" }, { href: "/hr/leave/holidays", label: "Holidays & leave types" }]} />;

export const AttendanceTabs = () => <HrTabs tabs={[{ href: "/hr/attendance", label: "Attendance Summary" }, { href: "/hr/attendance/shifts", label: "Shift" }]} />;

export const TimeTabs = () => (
  <HrTabs
    tabs={[
      { href: "/hr/time", label: "Time Logs" },
      { href: "/hr/time/timesheets", label: "Timesheets" },
      { href: "/hr/time/jobs", label: "Jobs" },
      { href: "/hr/time/projects", label: "Projects" },
      { href: "/hr/time/schedule", label: "Job Schedule" },
    ]}
  />
);

export const PerformanceTabs = () => <HrTabs tabs={[{ href: "/hr/performance", label: "Reviews" }, { href: "/hr/okr", label: "OKR" }]} />;
