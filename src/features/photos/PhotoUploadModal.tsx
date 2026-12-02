import { useState } from "react"
import { Check, Upload, X } from "lucide-react"
import { photoCategories, photoImageUrls } from "@/data/photos"
import type { Job } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"

export function PhotoUploadModal({
  jobs,
  onClose,
  onSave,
}: {
  jobs: Job[]
  onClose: () => void
  onSave: (photo: PropertyPhoto) => void
}) {
  const [jobId, setJobId] = useState(jobs[0].id)
  const [category, setCategory] = useState<PhotoCategory>(photoCategories[0])
  const [caption, setCaption] = useState("")
  const [progress, setProgress] = useState(0)
  const simulate = () => {
    setProgress(35)
    window.setTimeout(() => setProgress(72), 250)
    window.setTimeout(() => setProgress(100), 500)
  }
  const job = jobs.find((item) => item.id === jobId) || jobs[0]
  return (
    <div className="modal-layer">
      <button
        className="modal-scrim"
        aria-label="Close upload"
        onClick={onClose}
      />
      <div className="modal upload-modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Property media</span>
            <h2>Upload photos</h2>
            <p>Associate each batch with a job and documentation category.</p>
          </div>
          <button className="icon-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <button
            className={`upload-drop ${progress ? "has-file" : ""}`}
            onClick={simulate}
          >
            <Upload size={25} />
            <strong>
              {progress
                ? "restoration-field-photo.jpg"
                : "Drop photos here or choose files"}
            </strong>
            <span>
              {progress
                ? `${progress}% uploaded`
                : "JPG, PNG, or HEIC · Batch upload supported in prototype"}
            </span>
            {progress > 0 && (
              <div className="upload-progress">
                <div style={{ width: `${progress}%` }} />
              </div>
            )}
          </button>
          <div className="form-grid upload-fields">
            <label>
              Associated job
              <select
                value={jobId}
                onChange={(event) => setJobId(event.target.value)}
              >
                {jobs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} · {item.client}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Photo category
              <select
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as PhotoCategory)
                }
              >
                {photoCategories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="span-2">
              Caption / field note
              <textarea
                rows={3}
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="Describe the area, damage, or work shown…"
              />
            </label>
          </div>
          <div className="prototype-notice">
            This prototype simulates upload progress and adds a gallery record.
            It does not store the selected file externally.
          </div>
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button
            className="button primary"
            disabled={progress < 100 || !caption}
            onClick={() =>
              onSave({
                id: `PH-${210 + (Date.now() % 100)}`,
                jobId,
                client: job.client,
                category,
                url: photoImageUrls[Date.now() % photoImageUrls.length],
                caption,
                uploaded: "Just now",
                author: "Marcus Reed",
              })
            }
          >
            <Check size={15} /> Add to Gallery
          </button>
        </div>
      </div>
    </div>
  )
}
