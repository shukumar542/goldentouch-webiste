/** Picks one person or company; keeps a saved value that is no longer in the list. */
export function PersonSelect({
  value,
  options,
  onChange,
  disabled,
  allowNone = true,
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
  disabled?: boolean
  allowNone?: boolean
}) {
  const current = value && value !== "Unassigned" && !options.includes(value) ? [value] : []
  return (
    <select
      value={value || "Unassigned"}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    >
      {allowNone && <option value="Unassigned">Unassigned</option>}
      {[...current, ...options].map((name) => (
        <option key={name}>{name}</option>
      ))}
    </select>
  )
}
