import { Zap } from "lucide-react"
import {
  ENV_HEADERS,
  MOISTURE_HEADERS,
  REPORT_COMPANY,
  type ReportModel,
} from "@/lib/dryLogReport"

function ReportTable({ headers, rows, empty }: { headers: string[]; rows: string[][]; empty: string }) {
  return (
    <table className="dr-table">
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header}>{header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((row, index) => (
            <tr key={index}>
              {row.map((value, cellIndex) => (
                <td key={cellIndex}>{value}</td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={headers.length} className="dr-empty">
              {empty}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}

/** The printable Daily Drying Logs report (layout A: each room shows both of its tables). */
export function DryLogReport({ report }: { report: ReportModel }) {
  return (
    <article className="dry-report">
      <header className="dr-header">
        {REPORT_COMPANY.logoUrl ? (
          <img src={REPORT_COMPANY.logoUrl} alt="" className="dr-logo" />
        ) : (
          <div className="dr-logo-mark" aria-hidden="true">
            <Zap size={22} fill="currentColor" />
          </div>
        )}
        <div>
          <h1>{REPORT_COMPANY.name}</h1>
          <h2>{REPORT_COMPANY.title}</h2>
          <p>{REPORT_COMPANY.subtitle}</p>
        </div>
      </header>
      <dl className="dr-details">
        {report.details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      {report.levels.length === 0 && <p className="dr-empty-report">No levels or rooms have been added yet.</p>}
      {report.levels.map((level) => (
        <section key={level.heading} className="dr-level">
          <h3>{level.heading}</h3>
          {level.rooms.length === 0 && <p className="dr-empty-report">No rooms on this level.</p>}
          {level.rooms.map((room) => (
            <div key={room.title} className="dr-room">
              <h4>{room.title}</h4>
              {room.equipment && <p className="dr-equipment">Equipment Installed: {room.equipment}</p>}
              <ReportTable headers={ENV_HEADERS} rows={room.environment} empty="No environmental readings" />
              <ReportTable headers={MOISTURE_HEADERS} rows={room.moisture} empty="No moisture readings" />
            </div>
          ))}
        </section>
      ))}
    </article>
  )
}
