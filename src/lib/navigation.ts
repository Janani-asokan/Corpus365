import type { Role } from "@/domain/constants";

export type NavIcon =
  | "dashboard" | "subscriptions" | "orders" | "settings" | "clients" | "earnings" | "bulk" | "resources"
  | "partners" | "products" | "payouts" | "quotes" | "store" | "apps" | "submit" | "analytics" | "interest"
  | "profile" | "trials" | "saved" | "support" | "review" | "publishers" | "integrations" | "users" | "projects";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
  /** Match only the exact path (for section roots). */
  exact?: boolean;
}

export const DASHBOARD_NAV: Record<Role, NavItem[]> = {
  client: [
    { href: "/account", label: "My applications", icon: "apps", exact: true },
    { href: "/account/projects", label: "Projects & installations", icon: "projects" },
    { href: "/account/subscriptions", label: "Active subscriptions", icon: "subscriptions" },
    { href: "/account/trials", label: "Trial applications", icon: "trials" },
    { href: "/account/orders", label: "Billing history", icon: "orders" },
    { href: "/account/saved", label: "Saved applications", icon: "saved" },
    { href: "/account/support", label: "Support requests", icon: "support" },
    { href: "/settings", label: "Account settings", icon: "settings" },
  ],
  developer: [
    { href: "/developer", label: "Overview", icon: "dashboard", exact: true },
    { href: "/developer/apps", label: "My solutions", icon: "apps", exact: true },
    { href: "/developer/apps/new", label: "Submit a solution", icon: "submit" },
    { href: "/developer/projects", label: "Client projects", icon: "projects" },
    { href: "/developer/analytics", label: "Application analytics", icon: "analytics" },
    { href: "/developer/interest", label: "Customer interest", icon: "interest" },
    { href: "/developer/subscriptions", label: "Subscriptions", icon: "subscriptions" },
    { href: "/developer/earnings", label: "Earnings", icon: "earnings" },
    { href: "/developer/profile", label: "Technologist profile", icon: "profile" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ],
  partner: [
    { href: "/partner", label: "Dashboard", icon: "dashboard", exact: true },
    { href: "/partner/projects", label: "Projects", icon: "projects" },
    { href: "/partner/clients", label: "Clients & leads", icon: "clients" },
    { href: "/partner/earnings", label: "Earnings", icon: "earnings" },
    { href: "/partner/orders", label: "Bulk ordering", icon: "bulk" },
    { href: "/partner/resources", label: "Training & resources", icon: "resources" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: "dashboard", exact: true },
    { href: "/admin/projects", label: "Projects", icon: "projects" },
    { href: "/admin/users", label: "Users & sign-ins", icon: "users" },
    { href: "/admin/apps", label: "Application review", icon: "review" },
    { href: "/admin/developers", label: "Technologists", icon: "publishers" },
    { href: "/admin/partners", label: "Partners", icon: "partners" },
    { href: "/admin/orders", label: "Orders", icon: "orders" },
    { href: "/admin/payouts", label: "Payouts", icon: "payouts" },
    { href: "/admin/products", label: "Catalogue", icon: "products" },
    { href: "/admin/quotes", label: "Quote requests", icon: "quotes" },
    { href: "/admin/support", label: "Support", icon: "support" },
    { href: "/admin/integrations", label: "Keys & integrations", icon: "integrations" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  client: "Customer account",
  partner: "Partner portal",
  developer: "Technologist console",
  admin: "Admin",
};
