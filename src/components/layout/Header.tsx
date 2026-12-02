import { useState } from "react"
import { ChevronDown, Download, Menu, Plus, Search } from "lucide-react"
import { NotificationsMenu } from "@/components/layout/NotificationsMenu"
import type { DemoRole } from "@/types/auth"
import type { AppNotification } from "@/types/notification"

export function Header({
  role,
  notifications,
  onReadNotifications,
  query,
  onQuery,
  onMenu,
  onNew,
  onExport,
  onRole,
}: {
  role: DemoRole
  notifications: AppNotification[]
  onReadNotifications: () => void
  query: string
  onQuery: (value: string) => void
  onMenu: () => void
  onNew: () => void
  onExport: (kind: string) => void
  onRole: () => void
}) {
  const [exportOpen, setExportOpen] = useState(false)
  return (
    <header className="topbar">
      <button className="icon-button menu-button" onClick={onMenu}>
        <Menu size={20} />
      </button>
      <div className="global-search">
        <Search size={18} />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search clients, addresses, jobs, claims…"
        />
        <kbd>⌘ K</kbd>
      </div>
      <div className="header-actions">
        <div className="export-menu">
          <button
            className="button quiet"
            onClick={() => setExportOpen(!exportOpen)}
          >
            <Download size={16} />
            <span>Export</span>
            <ChevronDown size={14} />
          </button>
          {exportOpen && (
            <div className="menu-popover">
              <button
                onClick={() => {
                  onExport("Excel")
                  setExportOpen(false)
                }}
              >
                Export filtered Excel
              </button>
              <button
                onClick={() => {
                  onExport("PDF")
                  setExportOpen(false)
                }}
              >
                PDF summary preview
              </button>
            </div>
          )}
        </div>
        <NotificationsMenu
          notifications={notifications}
          onOpen={onReadNotifications}
        />
        <button className="header-profile" onClick={onRole}>
          <div className="avatar">
            {role === "Admin / Management" ? "MR" : "ET"}
          </div>
          <div>
            <strong>
              {role === "Admin / Management" ? "Marcus Reed" : "Elena Torres"}
            </strong>
            <span>{role}</span>
          </div>
          <ChevronDown size={14} />
        </button>
        <button className="button primary header-new" onClick={onNew}>
          <Plus size={17} /> New Job
        </button>
      </div>
    </header>
  )
}
