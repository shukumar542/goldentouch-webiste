import type { CSSProperties } from "react"

/** One grey shimmering block. Sizes are CSS lengths ("60%", 14 = 14px). */
export function Skeleton({
  width = "100%",
  height = 14,
  radius = 6,
  style,
}: {
  width?: string | number
  height?: string | number
  radius?: number
  style?: CSSProperties
}) {
  return <span className="skeleton" style={{ width, height, borderRadius: radius, ...style }} aria-hidden="true" />
}

/** Page title + description placeholder. */
function HeadingSkeleton() {
  return (
    <div className="sk-heading">
      <Skeleton width={110} height={10} />
      <Skeleton width={260} height={26} />
      <Skeleton width={380} height={12} />
    </div>
  )
}

/** Four or five stat cards in a row. */
function StatCardsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="sk-cards" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
      {Array.from({ length: count }, (_, index) => (
        <div className="sk-card" key={index}>
          <div className="sk-row">
            <Skeleton width={36} height={36} radius={9} />
            <div className="sk-stack">
              <Skeleton width="70%" height={11} />
              <Skeleton width="50%" height={20} />
            </div>
          </div>
          <Skeleton width="60%" height={10} />
        </div>
      ))}
    </div>
  )
}

/** A table: toolbar, header and rows. */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="sk-panel">
      <div className="sk-panel-head">
        <div className="sk-stack">
          <Skeleton width={160} height={16} />
          <Skeleton width={90} height={10} />
        </div>
        <Skeleton width={170} height={34} radius={8} />
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <div className="sk-table-row" key={index}>
          <Skeleton width={34} height={34} radius={8} />
          <div className="sk-stack">
            <Skeleton width="55%" height={12} />
            <Skeleton width="35%" height={10} />
          </div>
          <Skeleton width="80%" height={12} />
          <Skeleton width="60%" height={12} />
          <Skeleton width={70} height={22} radius={11} />
        </div>
      ))}
    </div>
  )
}

/** Kanban columns with cards (dashboard). */
function BoardSkeleton() {
  return (
    <div className="sk-panel">
      <div className="sk-panel-head">
        <div className="sk-stack">
          <Skeleton width={130} height={16} />
          <Skeleton width={90} height={10} />
        </div>
        <Skeleton width={230} height={36} radius={9} />
      </div>
      <div className="sk-board">
        {Array.from({ length: 4 }, (_, column) => (
          <div className="sk-column" key={column}>
            <Skeleton width="65%" height={13} />
            {Array.from({ length: column % 2 ? 1 : 2 }, (_, card) => (
              <div className="sk-job-card" key={card}>
                <Skeleton width={58} height={18} radius={5} />
                <Skeleton width="45%" height={11} />
                <Skeleton width="75%" height={15} />
                <Skeleton width="90%" height={10} />
                <Skeleton width="100%" height={44} radius={8} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Content area while a CRM page loads, shaped like the page. */
export function PageSkeleton({ page }: { page: string }) {
  const tablePages = ["Clients & Claims", "Estimates & Billing", "Document Vault & E-Sign", "Subcontractor Spreadsheet", "Vehicle Check"]
  return (
    <div className="sk-page" role="status" aria-label="Loading">
      <HeadingSkeleton />
      {page === "Dashboard" ? (
        <>
          <StatCardsSkeleton count={5} />
          <BoardSkeleton />
        </>
      ) : tablePages.includes(page) ? (
        <>
          <StatCardsSkeleton count={3} />
          <TableSkeleton />
        </>
      ) : (
        <div className="sk-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="sk-card tall" key={index}>
              <Skeleton width="100%" height={120} radius={8} />
              <Skeleton width="70%" height={13} />
              <Skeleton width="45%" height={10} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Whole app (sidebar + header + dashboard) while the saved session is checked. */
export function AppShellSkeleton() {
  return (
    <div className="sk-shell" role="status" aria-label="Loading your workspace">
      <aside className="sk-sidebar">
        <div className="sk-row">
          <Skeleton width={44} height={44} radius={10} style={{ opacity: 0.25 }} />
          <div className="sk-stack">
            <Skeleton width={110} height={13} style={{ opacity: 0.25 }} />
            <Skeleton width={80} height={10} style={{ opacity: 0.2 }} />
          </div>
        </div>
        {Array.from({ length: 9 }, (_, index) => (
          <Skeleton key={index} width={`${60 + ((index * 13) % 30)}%`} height={14} style={{ opacity: 0.18 }} />
        ))}
      </aside>
      <div className="sk-main">
        <header className="sk-topbar">
          <Skeleton width={420} height={38} radius={9} />
          <div className="sk-row">
            <Skeleton width={36} height={36} radius={9} />
            <Skeleton width={130} height={36} radius={9} />
          </div>
        </header>
        <PageSkeleton page="Dashboard" />
      </div>
    </div>
  )
}

/** Portal (technician / subcontractor / client) while its data loads. */
export function PortalSkeleton() {
  return (
    <div className="sk-shell" role="status" aria-label="Loading your portal">
      <aside className="sk-sidebar portal">
        <div className="sk-row">
          <Skeleton width={44} height={44} radius={10} style={{ opacity: 0.25 }} />
          <Skeleton width={110} height={13} style={{ opacity: 0.25 }} />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} width={`${55 + ((index * 11) % 30)}%`} height={14} style={{ opacity: 0.18 }} />
        ))}
      </aside>
      <div className="sk-main">
        <header className="sk-topbar">
          <div className="sk-stack">
            <Skeleton width={110} height={14} />
            <Skeleton width={140} height={10} />
          </div>
          <Skeleton width={120} height={34} radius={9} />
        </header>
        <div className="sk-page">
          <HeadingSkeleton />
          <Skeleton width="100%" height={58} radius={10} />
          <div className="sk-grid">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="sk-card" key={index}>
                <div className="sk-row spread">
                  <Skeleton width={62} height={20} radius={5} />
                  <Skeleton width={48} height={20} radius={5} />
                </div>
                <Skeleton width="40%" height={11} />
                <Skeleton width="65%" height={16} />
                <Skeleton width="85%" height={10} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
