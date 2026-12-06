import { useState } from "react"
import { List } from "lucide-react"

const OTHER = "__other__"

/**
 * A dropdown of common values with an "Other" option that switches to free
 * text. Works well on phones: one tap for the usual values, typing only when needed.
 */
export function PickOrType({
  value,
  options,
  label,
  onChange,
}: {
  value: string
  options: string[]
  label: string
  onChange: (value: string) => void
}) {
  const custom = value !== "" && !options.includes(value)
  const [typing, setTyping] = useState(custom)

  if (typing || custom)
    return (
      <span className="pick-or-type">
        <input
          className="dl-wide"
          value={value}
          autoFocus={typing && !value}
          placeholder="Type status"
          aria-label={label}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          className="cell-icon"
          aria-label={`Choose ${label.toLowerCase()} from the list`}
          title="Choose from list"
          onClick={() => {
            setTyping(false)
            onChange("")
          }}
        >
          <List size={13} />
        </button>
      </span>
    )

  return (
    <select
      className="dl-wide"
      value={value}
      aria-label={label}
      onChange={(event) => {
        if (event.target.value === OTHER) {
          setTyping(true)
          onChange("")
        } else onChange(event.target.value)
      }}
    >
      <option value="">Select…</option>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
      <option value={OTHER}>Other (type your own)…</option>
    </select>
  )
}
