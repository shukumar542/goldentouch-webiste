export function InfoRows({ rows }: { rows: string[][] }) {
  return (
    <div className="portal-info">
      {rows.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}
