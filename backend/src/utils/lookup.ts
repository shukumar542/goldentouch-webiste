const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (value: string) => UUID.test(value)

/** `:id` may be a uuid or a human-readable code (CL-2401, SUB-101, EST-25-184, DOC-310). */
export const idOrCode = (value: string) => (isUuid(value) ? { id: value } : { code: value })
