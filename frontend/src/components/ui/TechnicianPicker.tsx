import { Check } from "lucide-react"

const split = (value: string) =>
  value
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name && name !== "Unassigned")

/** Toggle buttons for choosing several technicians; the value is "Name, Name". */
export function TechnicianPicker({
  value,
  options,
  onChange,
  disabled,
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const selected = split(value)
  // A saved short name like "J. Foster" counts as the full name "Jamie Foster".
  const matches = (option: string, name: string) => {
    if (option === name) return true
    const short = /^(\w)\.\s*(.+)$/.exec(name)
    const [first, ...rest] = option.split(/\s+/)
    return !!short && first?.[0] === short[1] && rest.join(" ") === short[2]
  }
  const isOn = (option: string) => selected.some((name) => matches(option, name))
  const others = selected.filter((name) => !options.some((option) => matches(option, name)))
  const toggle = (option: string) => {
    const next = isOn(option)
      ? selected.filter((name) => !matches(option, name))
      : [...selected, option]
    onChange(next.join(", "))
  }
  if (options.length === 0 && others.length === 0)
    return <p className="picker-empty">No technicians yet. Add them in Settings → Users.</p>
  return (
    <div className="technician-picker" role="group">
      {[...others, ...options].map((option) => (
        <button
          type="button"
          key={option}
          disabled={disabled}
          className={isOn(option) || others.includes(option) ? "on" : ""}
          aria-pressed={isOn(option) || others.includes(option)}
          onClick={() => (others.includes(option) ? onChange(selected.filter((n) => n !== option).join(", ")) : toggle(option))}
        >
          {(isOn(option) || others.includes(option)) && <Check size={12} />}
          {option}
        </button>
      ))}
    </div>
  )
}
