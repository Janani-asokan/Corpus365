import { HrTabs } from "./hr-tabs";

export function HomeTabs() {
  return (
    <HrTabs
      tabs={[
        { href: "/hr/home", label: "Overview", exact: true },
        { href: "/hr/home/dashboard", label: "Dashboard" },
        { href: "/hr/home/calendar", label: "Calendar" },
        { href: "/hr/home/delegation", label: "Delegation" },
      ]}
    />
  );
}
