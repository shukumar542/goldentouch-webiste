import { useRef, useState } from "react"
import { Check, Upload, X } from "lucide-react"
import { photoCategories } from "@/data/photos"
import type { Job } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import { plural } from "@/lib/plural"

export function PhotoUploadModal({
  jobs,
  onClose,
  onSave,
}: {
  jobs: Job[]
  onClose: () => void
  /** The photo fields plus the chosen files; the parent uploads them. */
  onSave: (photo: PropertyPhoto, files: File[]) => void
}) {
  const [jobId, setJobId] = useState(jobs[0].id)
  const [category, setCategory] = useState<PhotoCategory>(photoCategories[0])
  const [caption, setCaption] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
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
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
          />
          <button
            className={`upload-drop ${files.length ? "has-file" : ""}`}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={25} />
            <strong>
              {files.length
                ? files.length === 1
                  ? files[0].name
                  : `${plural(files.length, "photo")} selected`
                : "Choose photos"}
            </strong>
            <span>
              {files.length
                ? "Click to choose different photos"
                : "JPG, PNG, WebP or HEIC · up to 20 photos, 15 MB each"}
            </span>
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
        </div>
        <div className="modal-footer">
          <button className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <span />
          <button
            className="button primary"
            disabled={!files.length || !caption}
            onClick={() =>
              onSave(
                {
                  id: "",
                  jobId,
                  client: job.client,
                  category,
                  url: "",
                  caption,
                  uploaded: "Just now",
                  author: "",
                },
                files,
              )
            }
          >
            <Check size={15} /> Add to Gallery
          </button>
        </div>
      </div>
    </div>
  )
}
