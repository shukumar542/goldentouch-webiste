import { MoreHorizontal, ShieldCheck, X, Zap } from "lucide-react"
import { canSeeNavItem, navItems } from "@/components/layout/navigation"
import type { DemoRole } from "@/types/auth"

export function Sidebar({
  role,
  active,
  open,
  onRole,
  onClose,
  onSelect,
}: {
  role: DemoRole
  active: string
  open: boolean
  onRole: () => void
  onClose: () => void
  onSelect: (value: string) => void
}) {
  return (
    <>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Zap size={21} fill="currentColor" />
          </div>
          <div>
            <strong>Golden Touch</strong>
            <span>Restoration Specialist</span>
          </div>
          <button className="icon-button sidebar-close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <nav>
          <span className="nav-label">Workspace</span>
          {navItems
            .filter((item) => canSeeNavItem(item, role))
            .map(({ label, icon: Icon, children = [] }) => (
              <div key={label}>
                <button
                  className={active === label ? "active" : ""}
                  onClick={() => onSelect(label)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {label === "Document Vault & E-Sign" && <em>7</em>}
                </button>
                {children
                  .filter((child) => canSeeNavItem(child, role))
                  .map(({ label: childLabel, icon: ChildIcon }) => (
                    <button
                      key={childLabel}
                      className={`nav-child ${active === childLabel ? "active" : ""}`}
                      onClick={() => onSelect(childLabel)}
                    >
                      <ChildIcon size={15} />
                      <span>{childLabel}</span>
                    </button>
                  ))}
              </div>
            ))}
        </nav>
        <div className="sidebar-help">
          <div className="help-icon">
            <ShieldCheck size={18} />
          </div>
          <strong>Operations healthy</strong>
          <span>All systems are up to date.</span>
          <button onClick={onRole}>Switch demo role</button>
        </div>
        <div className="sidebar-user">
          <div className="avatar">
            {role === "Admin / Management" ? "MR" : "ET"}
          </div>
          <div>
            <strong>
              {role === "Admin / Management" ? "Marcus Reed" : "Elena Torres"}
            </strong>
            <span>{role}</span>
          </div>
          <MoreHorizontal size={18} />
        </div>
      </aside>
    </>
  )
}
