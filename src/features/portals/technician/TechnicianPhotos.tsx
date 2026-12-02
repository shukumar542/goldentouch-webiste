import { useState } from "react"
import { Camera } from "lucide-react"
import { PortalHeading } from "@/features/portals/shared/PortalHeading"
import type { Job } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"

export function TechnicianPhotos({
  jobs,
  photos,
  onPhoto,
}: {
  jobs: Job[]
  photos: PropertyPhoto[]
  onPhoto: (jobId: string, category: PhotoCategory) => void
}) {
  const [jobId, setJobId] = useState(jobs[0]?.id || "")
  const [category, setCategory] = useState<PhotoCategory>(
    "Work-in-Progress / Equipment Placement",
  )
  return (
    <>
      <PortalHeading
        eyebrow="Field documentation"
        title="Job photos"
        description="Capture or add authorized photos for your assigned jobs."
      />
      <div className="field-upload">
        <Camera size={25} />
        <div>
          <strong>Quick camera upload</strong>
          <span>Choose the job and category first</span>
        </div>
        <select
          value={jobId}
          onChange={(event) => setJobId(event.target.value)}
        >
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.id} · {job.client}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as PhotoCategory)}
        >
          <option>Initial Damage / Pre-Mitigation</option>
          <option>Work-in-Progress / Equipment Placement</option>
          <option>Post-Restoration / Final Completion</option>
        </select>
        <button
          className="button primary"
          onClick={() => onPhoto(jobId, category)}
        >
          <Camera size={16} /> Simulate Camera Upload
        </button>
      </div>
      <div className="portal-photo-grid">
        {photos.map((photo) => (
          <article key={photo.id}>
            <img src={photo.url} alt={photo.caption} />
            <div>
              <strong>{photo.caption}</strong>
              <span>
                {photo.jobId} · {photo.category.split(" / ")[0]}
              </span>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
