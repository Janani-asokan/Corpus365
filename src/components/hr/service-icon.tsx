import {
  BadgeIndianRupee, BarChart3, CalendarDays, CalendarClock, CheckSquare, ClipboardCheck, Clock3, FileText, FolderOpen,
  Gift, Heart, Plane, Target, Timer, TrendingUp, UserMinus, UserPlus, Users, type LucideIcon,
} from "lucide-react";
import type { HrServiceIcon } from "@/content/hr-services";

export const SERVICE_ICONS: Record<HrServiceIcon, LucideIcon> = {
  onboarding: UserPlus,
  employees: Users,
  leave: CalendarDays,
  attendance: Clock3,
  shift: CalendarClock,
  time: Timer,
  performance: TrendingUp,
  files: FolderOpen,
  engagement: Heart,
  letters: FileText,
  travel: Plane,
  tasks: CheckSquare,
  offboarding: UserMinus,
  benefits: Gift,
  okr: Target,
  approvals: ClipboardCheck,
  compensation: BadgeIndianRupee,
  reports: BarChart3,
};

export function ServiceIcon({ name, color, size = "md" }: { name: HrServiceIcon; color: string; size?: "sm" | "md" }) {
  const Icon = SERVICE_ICONS[name];
  return (
    <span aria-hidden className={size === "md" ? "grid size-11 shrink-0 place-items-center rounded-xl" : "grid size-8 shrink-0 place-items-center rounded-lg"} style={{ backgroundColor: `${color}14`, color }}>
      <Icon className={size === "md" ? "size-5" : "size-4"} />
    </span>
  );
}
