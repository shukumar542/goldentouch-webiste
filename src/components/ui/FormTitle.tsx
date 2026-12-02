export function FormTitle({ title, text }: { title: string; text: string }) {
  return (
    <div className="section-title phase-title">
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  )
}
