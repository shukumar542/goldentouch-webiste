import { useEffect, useRef, useState } from "react"

/**
 * A spreadsheet cell that saves when the user leaves it (or presses Enter) and the value changed.
 * `money` cells accept numbers only; an empty money cell saves as null.
 */
export function EditableCell({
  value,
  money = false,
  placeholder,
  label,
  onSave,
}: {
  value: string | number | null
  money?: boolean
  placeholder?: string
  label: string
  onSave: (value: string | number | null) => Promise<boolean> | void
}) {
  const initial = value === null ? "" : String(value)
  const [text, setText] = useState(initial)
  const [saving, setSaving] = useState(false)
  const cancelled = useRef(false)
  useEffect(() => setText(initial), [initial])

  const commit = async () => {
    if (cancelled.current) {
      cancelled.current = false
      setText(initial)
      return
    }
    const trimmed = text.trim()
    if (trimmed === initial) return
    let next: string | number | null = trimmed
    if (money) {
      if (trimmed === "") next = null
      else {
        const number = Number(trimmed.replace(/[$,\s]/g, ""))
        if (!Number.isFinite(number) || number < 0) {
          setText(initial)
          return
        }
        next = Math.round(number * 100) / 100
      }
    }
    setSaving(true)
    const ok = await onSave(next)
    setSaving(false)
    if (ok === false) setText(initial)
  }

  return (
    <input
      className={`ledger-input${money ? " money" : ""}`}
      aria-label={label}
      inputMode={money ? "decimal" : undefined}
      value={text}
      placeholder={placeholder}
      disabled={saving}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur()
        if (event.key === "Escape") {
          cancelled.current = true
          event.currentTarget.blur()
        }
      }}
    />
  )
}
