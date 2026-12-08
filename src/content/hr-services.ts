/** Every Corpus365 HR service, in the order shown on the Operations page. */
export type HrServiceIcon =
  | "onboarding" | "employees" | "leave" | "attendance" | "shift" | "time" | "performance" | "files"
  | "engagement" | "letters" | "travel" | "tasks" | "offboarding" | "benefits" | "okr" | "approvals" | "compensation" | "reports";

export type HrService = { key: HrServiceIcon; title: string; href: string; description: string; color: string; adminOnly?: boolean };

export const HR_SERVICES: HrService[] = [
  { key: "onboarding", title: "Onboarding", href: "/hr/onboarding", description: "Offers, joining checklists and new-joiner records", color: "#0e9f6e", adminOnly: true },
  { key: "employees", title: "Employee Information", href: "/hr/employees", description: "Directory, profiles, reporting lines and career history", color: "#2563eb" },
  { key: "leave", title: "Leave Tracker", href: "/hr/leave", description: "Apply, approve and track leave balances and holidays", color: "#e11d48" },
  { key: "attendance", title: "Attendance", href: "/hr/attendance", description: "Check-in, check-out, weekly summary and corrections", color: "#7c3aed" },
  { key: "shift", title: "Shift", href: "/hr/attendance/shifts", description: "Working hours, grace periods and assignments", color: "#0891b2" },
  { key: "time", title: "Time Tracker", href: "/hr/time", description: "Time logs, timer, timesheets, jobs and projects", color: "#ea580c" },
  { key: "performance", title: "Performance", href: "/hr/performance", description: "Reviews with ratings, strengths and improvements", color: "#ca8a04" },
  { key: "files", title: "Files", href: "/hr/files", description: "Policies for everyone and private employee documents", color: "#475569" },
  { key: "engagement", title: "Employee Engagement", href: "/hr/engagement", description: "Announcements and praise for colleagues", color: "#db2777" },
  { key: "letters", title: "HR Letters", href: "/hr/letters", description: "Templates and issued letters, ready to print", color: "#4f46e5" },
  { key: "travel", title: "Travel", href: "/hr/travel", description: "Business travel requests and approvals", color: "#0d9488" },
  { key: "tasks", title: "Tasks", href: "/hr/tasks", description: "Assign and track to-dos across the team", color: "#16a34a" },
  { key: "offboarding", title: "Offboarding", href: "/hr/offboarding", description: "Exit checklists, handover and final settlement", color: "#dc2626", adminOnly: true },
  { key: "benefits", title: "Benefits", href: "/hr/benefits", description: "Reimbursement claims with bills and approvals", color: "#9333ea" },
  { key: "okr", title: "OKR", href: "/hr/okr", description: "Objectives and measurable key results each quarter", color: "#0284c7" },
  { key: "approvals", title: "Approvals", href: "/hr/approvals", description: "Everything waiting for your decision", color: "#65a30d" },
  { key: "compensation", title: "Compensation", href: "/hr/compensation", description: "Salary structures and revisions", color: "#b45309", adminOnly: true },
  { key: "reports", title: "Reports", href: "/hr/reports", description: "Leave, attendance, time and OKR reports", color: "#334155" },
];
