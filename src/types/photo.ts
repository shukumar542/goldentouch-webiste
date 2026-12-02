export type PhotoCategory = "Initial Damage / Pre-Mitigation" | "Work-in-Progress / Equipment Placement" | "Post-Restoration / Final Completion"

export type PropertyPhoto = {
  id: string
  jobId: string
  client: string
  category: PhotoCategory
  url: string
  caption: string
  uploaded: string
  author: string
}
