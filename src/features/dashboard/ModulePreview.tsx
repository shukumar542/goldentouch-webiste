import { Check, ChevronLeft, List } from "lucide-react"
import { navItems } from "@/components/layout/navigation"

export function ModulePreview({
  name,
  onBack,
}: {
  name: string
  onBack: () => void
}) {
  const item = navItems.find((nav) => nav.label === name)
  const Icon = item?.icon || List
  return (
    <div className="module-preview">
      <div className="module-icon">
        <Icon size={28} />
      </div>
      <span className="eyebrow">Next implementation phase</span>
      <h1>{name}</h1>
      <p>
        The navigation and permission boundary for this module are established.
        The complete workflow will be added after the Phase 1 visual direction
        and navigation are confirmed.
      </p>
      <div className="module-features">
        <div>
          <Check size={17} />
          Connected shared records
        </div>
        <div>
          <Check size={17} />
          Role-based access
        </div>
        <div>
          <Check size={17} />
          Responsive workspace
        </div>
      </div>
      <button className="button primary" onClick={onBack}>
        <ChevronLeft size={16} /> Return to dashboard
      </button>
    </div>
  )
}
