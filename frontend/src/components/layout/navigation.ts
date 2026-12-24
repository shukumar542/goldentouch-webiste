import {
  CalendarDays,
  Camera,
  CircleDollarSign,
  FileSignature,
  FileSpreadsheet,
  HardHat,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  Truck,
  Users,
} from "lucide-react"
import type { DemoRole } from "@/types/auth"

export type NavItem = {
  label: string
  icon: LucideIcon
  /** Roles that see this item. Omitted = every CRM role (Admin and Office Staff). */
  roles?: DemoRole[]
  /** Sub-items shown indented under this item. */
  children?: NavItem[]
}

const adminOnly: DemoRole[] = ["Admin / Management"]

export const navItems: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Clients & Claims", icon: Users },
  { label: "Estimates & Billing", icon: CircleDollarSign },
  {
    label: "Subcontractors",
    icon: HardHat,
    children: [
      { label: "Subcontractor Spreadsheet", icon: FileSpreadsheet, roles: adminOnly },
    ],
  },
  { label: "Property Photos", icon: Camera },
  { label: "Document Vault & E-Sign", icon: FileSignature },
  { label: "Work Calendar", icon: CalendarDays },
  { label: "Vehicle Check", icon: Truck },
  { label: "Settings", icon: Settings, roles: adminOnly },
]

export const canSeeNavItem = (item: NavItem, role: DemoRole) =>
  !item.roles || item.roles.includes(role)

/** Every page, including sub-items, in menu order. */
export const allNavItems: NavItem[] = navItems.flatMap((item) => [item, ...(item.children ?? [])])
export const NAV_LABELS = allNavItems.map((item) => item.label)
