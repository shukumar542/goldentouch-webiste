import type { CustomFieldDefinition } from "@/types/settings"

/** Fields that are required and still empty, by id. */
export const missingCustomFields = (
  fields: CustomFieldDefinition[],
  recordType: CustomFieldDefinition["recordType"],
  values: Record<string, string> | undefined,
) =>
  fields
    .filter((field) => field.recordType === recordType && field.required && !values?.[field.id]?.trim())
    .map((field) => field.label)

/** Inputs for the custom fields of one record type (Settings → Custom fields). */
export function CustomFieldInputs({
  fields,
  recordType,
  values,
  onChange,
}: {
  fields: CustomFieldDefinition[]
  recordType: CustomFieldDefinition["recordType"]
  values: Record<string, string> | undefined
  onChange: (values: Record<string, string>) => void
}) {
  const own = fields.filter((field) => field.recordType === recordType)
  if (own.length === 0) return null
  return (
    <>
      {own.map((field) => (
        <label key={field.id}>
          {field.label}
          {field.required ? " *" : ""}
          <input
            type={field.type === "Number" ? "number" : field.type === "Date" ? "date" : "text"}
            value={values?.[field.id] ?? ""}
            onChange={(event) => onChange({ ...values, [field.id]: event.target.value })}
          />
        </label>
      ))}
    </>
  )
}
