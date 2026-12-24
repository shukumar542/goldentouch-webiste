import { useEffect, useRef, useState } from "react"
import { ChevronDown, Download, LogOut, Menu, Plus, Search, Settings } from "lucide-react"
import { NotificationsMenu } from "@/components/layout/NotificationsMenu"
import type { DemoRole } from "@/types/auth"
import type { AppNotification } from "@/types/notification"

export function Header({
  role,
  userName,
  userInitials,
  notifications,
  onReadNotifications,
  query,
  onQuery,
  onMenu,
  onNew,
  onExport,
  onRole,
  onSettings,
}: {
  role: DemoRole
  userName: string
  userInitials: string
  notifications: AppNotification[]
  onReadNotifications: () => void
  query: string
  onQuery: (value: string) => void
  onMenu: () => void
  onNew: () => void
  onExport: (kind: string) => void
  onRole: () => void
  /** Opens Settings; left out for roles that can't see it. */
  onSettings?: () => void
}) {
  const [exportOpen, setExportOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)
  // Close the profile menu on an outside click or Escape.
  useEffect(() => {
    if (!profileOpen) return
    const onDown = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [profileOpen])
  const searchRef = useRef<HTMLInputElement>(null)
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
  // Ctrl+K (⌘K on Mac) jumps to the search box; Escape clears and leaves it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
  return (
    <header className="topbar">
      <button className="icon-button menu-button" onClick={onMenu}>
        <Menu size={20} />
      </button>
      <div className="global-search">
        <Search size={18} />
        <input
          ref={searchRef}
          aria-label="Search"
          value={query}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              onQuery("")
              event.currentTarget.blur()
            }
          }}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search clients, addresses, jobs, claims…"
        />
        <kbd>{isMac ? "⌘ K" : "Ctrl K"}</kbd>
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
        <div className="export-menu" ref={profileRef}>
        <button
          className="header-profile"
          aria-haspopup="menu"
          aria-expanded={profileOpen}
          onClick={() => setProfileOpen(!profileOpen)}
        >
          <div className="avatar">
            {userInitials}
          </div>
          <div>
            <strong>
              {userName}
            </strong>
            <span>{role}</span>
          </div>
          <ChevronDown size={14} />
        </button>
          {profileOpen && (
            <div className="menu-popover profile-popover" role="menu">
              {onSettings && (
                <button
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false)
                    onSettings()
                  }}
                >
                  <Settings size={15} /> Settings
                </button>
              )}
              <button
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  onRole()
                }}
              >
                <LogOut size={15} /> Sign out
              </button>
            </div>
          )}
        </div>
        <button className="button primary header-new" onClick={onNew}>
          <Plus size={17} /> New Job
        </button>
      </div>
    </header>
  )
}
