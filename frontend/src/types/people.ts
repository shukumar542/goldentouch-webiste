/** Names that can be assigned on jobs and events, from the user directory and subcontractor list. */
export type PeopleOptions = {
  /** Admin and office staff (project managers) */
  managers: string[]
  technicians: string[]
  subcontractors: string[]
}

export const NO_PEOPLE: PeopleOptions = { managers: [], technicians: [], subcontractors: [] }
