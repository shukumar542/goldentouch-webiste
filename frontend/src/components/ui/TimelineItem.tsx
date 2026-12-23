import { Check } from "lucide-react"

export function TimelineItem({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="timeline-item">
      <span>
        <Check size={13} />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{meta}</p>
      </div>
    </div>
  )
}
