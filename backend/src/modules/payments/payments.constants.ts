/** Services a job can be paid for; estimates and cheques are assigned to one of these. */
export const SERVICE_TYPES = ["Mitigation", "Packout", "Debris Removal", "Asbestos", "Rebuild", "Repair", "Mold"] as const
export type ServiceType = (typeof SERVICE_TYPES)[number]
