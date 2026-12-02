import type { ReactNode } from "react"
import {
  BriefcaseBusiness,
  HardHat,
  ShieldCheck,
  User,
  Users,
} from "lucide-react"
import type { DemoRole } from "@/types/auth"

export const demoAccounts: {
  role: DemoRole
  name: string
  email: string
  icon: ReactNode
}[] = [
  {
    role: "Admin / Management",
    name: "Marcus Reed",
    email: "admin@goldentouch.example.com",
    icon: <ShieldCheck size={17} />,
  },
  {
    role: "Office Staff / Project Manager",
    name: "Elena Torres",
    email: "office@goldentouch.example.com",
    icon: <BriefcaseBusiness size={17} />,
  },
  {
    role: "Technician / Field Team",
    name: "Jamie Foster",
    email: "technician@goldentouch.example.com",
    icon: <HardHat size={17} />,
  },
  {
    role: "Subcontractor",
    name: "Peak Roofing",
    email: "partner@goldentouch.example.com",
    icon: <Users size={17} />,
  },
  {
    role: "Client / Property Owner",
    name: "Sarah Mitchell",
    email: "client@goldentouch.example.com",
    icon: <User size={17} />,
  },
]
