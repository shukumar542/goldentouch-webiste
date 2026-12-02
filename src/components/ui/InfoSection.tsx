export function InfoSection({
  title,
  rows,
}: {
  title: string
  rows: string[][]
}) {
  return (
    <div className="info-tab">
      <h3>{title}</h3>
      <div className="info-list">
        {rows.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}
