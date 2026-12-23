import { useState } from "react"
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Image,
  Maximize2,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { PageHeader } from "@/components/ui/PageHeader"
import { photoCategories } from "@/data/photos"
import { PhotoUploadModal } from "@/features/photos/PhotoUploadModal"
import { downloadPhotosZip } from "@/lib/photoZip"
import type { Job } from "@/types/job"
import type { PhotoCategory, PropertyPhoto } from "@/types/photo"
import { plural } from "@/lib/plural"

export function PhotosModule({
  photos,
  jobs,
  query,
  onAdd,
  onDelete,
  notify,
}: {
  photos: PropertyPhoto[]
  jobs: Job[]
  query: string
  onAdd: (photo: PropertyPhoto, files: File[]) => void
  onDelete: (id: string) => void
  notify: (message: string) => void
}) {
  const [category, setCategory] = useState<PhotoCategory | "All categories">(
    "All categories",
  )
  const [jobId, setJobId] = useState("All jobs")
  const [selected, setSelected] = useState<string[]>([])
  const [lightbox, setLightbox] = useState<PropertyPhoto | null>(null)
  const [uploading, setUploading] = useState(false)
  const [zipping, setZipping] = useState(false)
  const filtered = photos.filter(
    (photo) =>
      [photo.client, photo.jobId, photo.caption].some((value) =>
        value.toLowerCase().includes(query.toLowerCase()),
      ) &&
      (category === "All categories" || photo.category === category) &&
      (jobId === "All jobs" || photo.jobId === jobId),
  )
  const downloadZip = async (list: PropertyPhoto[]) => {
    setZipping(true)
    try {
      const name = jobId === "All jobs" ? "property-photos" : `${jobId}-photos`
      const failed = await downloadPhotosZip(list, `${name}.zip`)
      notify(
        failed
          ? `ZIP downloaded. ${failed} photo${failed === 1 ? "" : "s"} could not be added.`
          : `ZIP downloaded with ${list.length} photo${list.length === 1 ? "" : "s"}`,
      )
      setSelected([])
    } catch {
      notify("The photos could not be downloaded. Please try again.")
    } finally {
      setZipping(false)
    }
  }
  const moveLightbox = (direction: number) => {
    if (!lightbox) return
    const index = filtered.findIndex((photo) => photo.id === lightbox.id)
    setLightbox(
      filtered[(index + direction + filtered.length) % filtered.length],
    )
  }
  return (
    <>
      <PageHeader
        eyebrow="Field media"
        title="Property Photos"
        description="Review damage documentation, progress photos, and final-completion records by job."
        label="Upload Photos"
        onAction={() => (jobs.length ? setUploading(true) : notify("Create a job first, then add its photos"))}
        icon={<Upload size={16} />}
      />
      <div className="photo-summary">
        {photoCategories.map((item, index) => (
          <button
            key={item}
            className={category === item ? "active" : ""}
            onClick={() =>
              setCategory(category === item ? "All categories" : item)
            }
          >
            <div className={`photo-summary-icon c${index}`}>
              <Image size={18} />
            </div>
            <div>
              <span>{item}</span>
              <strong>
                {photos.filter((photo) => photo.category === item).length}{" "}
                photos
              </strong>
            </div>
          </button>
        ))}
      </div>
      <section className="data-panel">
        <div className="data-toolbar">
          <div>
            <h2>Media gallery</h2>
            <p>{plural(filtered.length, "photo")} across connected jobs</p>
          </div>
          <div className="gallery-tools">
            {selected.length > 0 && <span>{selected.length} selected</span>}
            {(selected.length > 0 || filtered.length > 0) && (
              <button
                className="button secondary"
                disabled={zipping}
                onClick={() =>
                  downloadZip(
                    selected.length
                      ? photos.filter((photo) => selected.includes(photo.id))
                      : filtered,
                  )
                }
              >
                <Download size={14} />{" "}
                {zipping
                  ? "Preparing ZIP…"
                  : selected.length
                    ? "Download ZIP"
                    : `Download all (${filtered.length})`}
              </button>
            )}
            <label className="compact-filter">
              <Filter size={15} />
              <select
                value={jobId}
                onChange={(event) => setJobId(event.target.value)}
              >
                <option>All jobs</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.id} · {job.client}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {filtered.length ? (
          <div className="photo-grid">
            {filtered.map((photo) => (
              <article
                className={`photo-card ${
                  selected.includes(photo.id) ? "selected" : ""
                }`}
                key={photo.id}
              >
                <div className="photo-frame">
                  <img src={photo.url} alt={photo.caption} />
                  <label className="photo-select">
                    <input
                      type="checkbox"
                      checked={selected.includes(photo.id)}
                      onChange={() =>
                        setSelected((current) =>
                          current.includes(photo.id)
                            ? current.filter((id) => id !== photo.id)
                            : [...current, photo.id],
                        )
                      }
                    />
                    <span>
                      <Check size={12} />
                    </span>
                  </label>
                  <button
                    className="photo-expand"
                    onClick={() => setLightbox(photo)}
                  >
                    <Maximize2 size={16} />
                  </button>
                  <span className="photo-category">
                    {photo.category.split(" / ")[0]}
                  </span>
                </div>
                <div className="photo-card-body">
                  <strong>{photo.caption}</strong>
                  <span>
                    {photo.jobId} · {photo.client}
                  </span>
                  <small>
                    {photo.uploaded} · {photo.author}
                  </small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-module">
            <Image size={25} />
            <h3>No photos match these filters</h3>
            <p>Clear the active filters or upload a new property photo.</p>
          </div>
        )}
      </section>
      {uploading && (
        <PhotoUploadModal
          jobs={jobs}
          onClose={() => setUploading(false)}
          onSave={(photo, files) => {
            onAdd(photo, files)
            setUploading(false)
          }}
        />
      )}
      {lightbox && (
        <div className="lightbox">
          <button
            className="lightbox-scrim"
            aria-label="Close photo"
            onClick={() => setLightbox(null)}
          />
          <div className="lightbox-content">
            <div className="lightbox-head">
              <div>
                <strong>{lightbox.caption}</strong>
                <span>
                  {lightbox.jobId} · {lightbox.category}
                </span>
              </div>
              <button onClick={() => setLightbox(null)}>
                <X size={20} />
              </button>
            </div>
            <img src={lightbox.url} alt={lightbox.caption} />
            <button
              className="lightbox-nav prev"
              onClick={() => moveLightbox(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              className="lightbox-nav next"
              onClick={() => moveLightbox(1)}
            >
              <ChevronRight size={22} />
            </button>
            <div className="lightbox-foot">
              <span>
                Uploaded {lightbox.uploaded} by {lightbox.author}
              </span>
              <button
                className="danger-link"
                onClick={() => {
                  onDelete(lightbox.id)
                  setLightbox(null)
                }}
              >
                <Trash2 size={14} /> Delete photo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
