import { type ReactNode, useState } from "react"
import { BrandLogo } from "@/components/ui/BrandLogo"
import { Bell, ChevronRight, LogOut, Menu, X } from "lucide-react"

export function PortalShell({
  role,
  identity,
  subtitle,
  initials,
  nav,
  active,
  onNav,
  onSwitchRole,
  children,
}: {
  role: string
  identity: string
  subtitle: string
  initials: string
  nav: { label: string; icon: ReactNode }[]
  active: string
  onNav: (label: string) => void
  onSwitchRole: () => void
  children: ReactNode
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="portal-shell">
      {menuOpen && (
        <button
          className="portal-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`portal-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="portal-brand">
          <BrandLogo className="brand-logo-sidebar" />
          <div>
            <strong>Golden Touch</strong>
            <span>{role} portal</span>
          </div>
          <button className="portal-close" onClick={() => setMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <nav>
          <span className="nav-label">My workspace</span>
          {nav.map((item) => (
            <button
              className={active === item.label ? "active" : ""}
              key={item.label}
              onClick={() => {
                onNav(item.label)
                setMenuOpen(false)
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button className="portal-switch" onClick={onSwitchRole}>
          <LogOut size={16} />
          Switch demo role
        </button>
        <div className="portal-user">
          <div>{initials}</div>
          <span>
            <strong>{identity}</strong>
            <small>{subtitle}</small>
          </span>
        </div>
      </aside>
      <div className="portal-workspace">
        <header className="portal-topbar">
          <button className="portal-menu" onClick={() => setMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <div>
            <strong>{active}</strong>
            <span>{role} workspace</span>
          </div>
          <button className="portal-notification">
            <Bell size={18} />
            <span />
          </button>
          <button className="portal-role-button" onClick={onSwitchRole}>
            {identity}
            <ChevronRight size={14} />
          </button>
        </header>
        <main className="portal-main">{children}</main>
      </div>
      <nav className="portal-bottom-nav">
        {nav.slice(0, 5).map((item) => (
          <button
            className={active === item.label ? "active" : ""}
            key={item.label}
            onClick={() => onNav(item.label)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
