import { useEffect, useRef, useState } from "react"
import {
  Check,
  Eye,
  FileImage,
  LoaderCircle,
  Package,
  Plus,
  ReceiptText,
  Save,
  Search,
  Trash2,
  Truck,
  Upload,
  Wrench,
} from "lucide-react"
import { vehicleOptions } from "@/data/resourceOptions"
import { AddResourceDialog } from "@/features/resources/AddResourceDialog"
import { ReceiptLines } from "@/features/resources/ReceiptLines"
import { ResourceSection } from "@/features/resources/ResourceSection"
import { totalReceipt } from "@/features/resources/totalReceipt"
import { formatCurrencyPrecise } from "@/lib/format"
import type { DemoRole } from "@/types/auth"
import type { JobResourceRecord, MaterialItem } from "@/types/resources"

export function ResourcesCostsTab({
  record,
  role,
  onSave,
  onUploadReceipts,
  focus,
}: {
  record: JobResourceRecord
  role: DemoRole
  onSave: (record: JobResourceRecord, action: string) => void
  /** Uploads receipt files to the server; the saved record comes back through `record`. */
  onUploadReceipts?: (files: File[]) => void
  focus?: "equipment" | "materials" | "vehicles" | "receipts"
}) {
  const [draft, setDraft] = useState(record)
  // Show the server's copy after every save or upload.
  useEffect(() => setDraft(record), [record])
  const [adding, setAdding] = useState<"equipment" | "material" | null>(null)
  const [equipmentSearch, setEquipmentSearch] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)
  const equipmentTotal = draft.equipment.reduce(
    (sum, item) => sum + item.quantity * item.daysUsed * item.dailyCost,
    0,
  )
  const materialTotal = draft.materials.reduce(
    (sum, item) => sum + item.quantity * item.unitCost,
    0,
  )
  const vehicleTotal = draft.vehicles.reduce(
    (sum, item) => sum + (item.daysUsed || 0) * (item.dailyCost || 0),
    0,
  )
  const receiptTotal = draft.receipts.reduce(
    (sum, receipt) => sum + totalReceipt(receipt),
    0,
  )
  const addReceipt = (files: FileList | null) => {
    if (!files?.length) return
    if (onUploadReceipts) {
      onUploadReceipts(Array.from(files))
      return
    }
    const additions = Array.from(files).map((file, index) => ({
      id: `RC-${Date.now()}-${index}`,
      fileName: file.name,
      store: "Receipt scan",
      date: "Just now",
      status: "Processing" as const,
      previewUrl: URL.createObjectURL(file),
      fileType: file.type,
      lines: [
        {
          id: `RL-${Date.now()}-${index}`,
          item: "Review extracted item",
          store: "Receipt scan",
          quantity: 1,
          unitPrice: 0,
          paidAmount: 0,
          pendingAmount: 0,
        },
      ],
    }))
    const next = { ...draft, receipts: [...draft.receipts, ...additions] }
    setDraft(next)
    onSave(
      next,
      `${additions.length} receipt image${
        additions.length === 1 ? "" : "s"
      } uploaded`,
    )
    window.setTimeout(() => {
      setDraft((current) => ({
        ...current,
        receipts: current.receipts.map((receipt) =>
          additions.some((addition) => addition.id === receipt.id)
            ? { ...receipt, status: "Ready for review" }
            : receipt,
        ),
      }))
    }, 1100)
  }
  return (
    <div className="resources-tab">
      <div className="resource-summary">
        <div>
          <span>Equipment</span>
          <strong>{formatCurrencyPrecise(equipmentTotal)}</strong>
        </div>
        <div>
          <span>Materials</span>
          <strong>{formatCurrencyPrecise(materialTotal)}</strong>
        </div>
        <div>
          <span>Vehicles</span>
          <strong>{formatCurrencyPrecise(vehicleTotal)}</strong>
        </div>
        {role === "Admin / Management" && (
          <div>
            <span>Expenses (receipts)</span>
            <strong>{formatCurrencyPrecise(receiptTotal)}</strong>
          </div>
        )}
        <div className="total">
          <span>Total job resource cost</span>
          <strong>
            {formatCurrencyPrecise(
              equipmentTotal +
                materialTotal +
                vehicleTotal +
                (role === "Admin / Management" ? receiptTotal : 0),
            )}
          </strong>
        </div>
      </div>

      {(!focus || focus === "equipment") && (
        <ResourceSection
          number="1"
          icon={<Wrench size={17} />}
          title="Equipment"
          description="Equipment used on this job, including quantity and deployment days."
          action={
            <div className="resource-actions">
              <label className="resource-search">
                <Search size={13} />
                <input
                  value={equipmentSearch}
                  onChange={(event) => setEquipmentSearch(event.target.value)}
                  placeholder="Search equipment"
                />
              </label>
              <button
                className="button secondary"
                onClick={() => setAdding("equipment")}
              >
                <Plus size={14} /> Add equipment
              </button>
            </div>
          }
        >
          <div className="resource-table equipment-table">
            <div className="resource-table-head">
              <span>Equipment</span>
              <span>Qty</span>
              <span>Days used</span>
              <span>Cost / day</span>
              <span>Total cost</span>
              <span />
            </div>
            {draft.equipment
              .filter((item) =>
                item.name.toLowerCase().includes(equipmentSearch.toLowerCase()),
              )
              .map((item) => (
                <div key={item.id}>
                  <input
                    value={item.name}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        equipment: draft.equipment.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, name: event.target.value }
                            : entry,
                        ),
                      })
                    }
                  />
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        equipment: draft.equipment.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, quantity: Number(event.target.value) }
                            : entry,
                        ),
                      })
                    }
                  />
                  <input
                    type="number"
                    value={item.daysUsed}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        equipment: draft.equipment.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, daysUsed: Number(event.target.value) }
                            : entry,
                        ),
                      })
                    }
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.dailyCost}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        equipment: draft.equipment.map((entry) =>
                          entry.id === item.id
                            ? {
                                ...entry,
                                dailyCost: Number(event.target.value),
                              }
                            : entry,
                        ),
                      })
                    }
                  />
                  <strong>
                    {formatCurrencyPrecise(
                      item.quantity * item.daysUsed * item.dailyCost,
                    )}
                  </strong>
                  <button
                    aria-label={`Remove ${item.name}`}
                    onClick={() => {
                      if (!window.confirm(`Remove ${item.name} from this job?`))
                        return
                      setDraft({
                        ...draft,
                        equipment: draft.equipment.filter(
                          (entry) => entry.id !== item.id,
                        ),
                      })
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            <footer>
              <strong>Total cost of equipment used</strong>
              <span>{formatCurrencyPrecise(equipmentTotal)}</span>
            </footer>
          </div>
        </ResourceSection>
      )}

      {(!focus || focus === "materials") && (
        <ResourceSection
          number="2"
          icon={<Package size={17} />}
          title="Materials"
          description="Mitigation, rebuild, and tool materials used on the property."
          action={
            <button
              className="button secondary"
              onClick={() => setAdding("material")}
            >
              <Plus size={14} /> Add material
            </button>
          }
        >
          <div className="resource-table materials-table">
            <div className="resource-table-head">
              <span>Category</span>
              <span>Subcategory</span>
              <span>Quantity</span>
              <span>Unit cost</span>
              <span>Total cost</span>
              <span />
            </div>
            {draft.materials.map((item) => (
              <div key={item.id}>
                <select
                  value={item.category}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      materials: draft.materials.map((entry) =>
                        entry.id === item.id
                          ? {
                              ...entry,
                              category: event.target
                                .value as MaterialItem["category"],
                            }
                          : entry,
                      ),
                    })
                  }
                >
                  <option>Mitigation</option>
                  <option>Rebuild</option>
                  <option>Tools</option>
                  <option>Contents</option>
                  <option>Cleaning</option>
                  <option>Other</option>
                </select>
                <input
                  value={item.subCategory}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      materials: draft.materials.map((entry) =>
                        entry.id === item.id
                          ? { ...entry, subCategory: event.target.value }
                          : entry,
                      ),
                    })
                  }
                />
                <div className="quantity-unit">
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        materials: draft.materials.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, quantity: Number(event.target.value) }
                            : entry,
                        ),
                      })
                    }
                  />
                  <input
                    value={item.unit}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        materials: draft.materials.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, unit: event.target.value }
                            : entry,
                        ),
                      })
                    }
                  />
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.unitCost}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      materials: draft.materials.map((entry) =>
                        entry.id === item.id
                          ? { ...entry, unitCost: Number(event.target.value) }
                          : entry,
                      ),
                    })
                  }
                />
                <strong>
                  {formatCurrencyPrecise(item.quantity * item.unitCost)}
                </strong>
                <button
                  aria-label={`Remove ${item.subCategory}`}
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Remove ${item.subCategory} from this job?`,
                      )
                    )
                      return
                    setDraft({
                      ...draft,
                      materials: draft.materials.filter(
                        (entry) => entry.id !== item.id,
                      ),
                    })
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <footer>
              <strong>Total cost of materials used</strong>
              <span>{formatCurrencyPrecise(materialTotal)}</span>
            </footer>
          </div>
        </ResourceSection>
      )}

      {(!focus || focus === "vehicles") && (
        <ResourceSection
          number="3"
          icon={<Truck size={17} />}
          title="Vehicles used"
          description="Company vehicles and trailers assigned to this job."
        >
          <div className="vehicle-picker">
            <select
              onChange={(event) => {
                const value = event.target.value
                if (
                  value &&
                  !draft.vehicles.some((vehicle) => vehicle.name === value)
                )
                  setDraft({
                    ...draft,
                    vehicles: [
                      ...draft.vehicles,
                      { id: `VH-${Date.now()}`, name: value },
                    ],
                  })
                event.target.value = ""
              }}
              defaultValue=""
            >
              <option value="" disabled>
                Choose vehicle…
              </option>
              {vehicleOptions.map((vehicle) => (
                <option key={vehicle}>{vehicle}</option>
              ))}
            </select>
            <div className="resource-table vehicle-table">
              <div className="resource-table-head">
                <span>Vehicle name</span>
                <span>Days used</span>
                <span>Cost / day</span>
                <span>Total cost</span>
                <span />
              </div>
              {draft.vehicles.map((vehicle) => (
                <div key={vehicle.id}>
                  <strong>{vehicle.name}</strong>
                  <input
                    aria-label={`${vehicle.name} days used`}
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={vehicle.daysUsed ?? ""}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        vehicles: draft.vehicles.map((item) =>
                          item.id === vehicle.id
                            ? {
                                ...item,
                                daysUsed: event.target.value
                                  ? Number(event.target.value)
                                  : undefined,
                              }
                            : item,
                        ),
                      })
                    }
                  />
                  <input
                    aria-label={`${vehicle.name} cost per day`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Optional"
                    value={vehicle.dailyCost ?? ""}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        vehicles: draft.vehicles.map((item) =>
                          item.id === vehicle.id
                            ? {
                                ...item,
                                dailyCost: event.target.value
                                  ? Number(event.target.value)
                                  : undefined,
                              }
                            : item,
                        ),
                      })
                    }
                  />
                  <strong>
                    {vehicle.daysUsed && vehicle.dailyCost
                      ? formatCurrencyPrecise(
                          vehicle.daysUsed * vehicle.dailyCost,
                        )
                      : "—"}
                  </strong>
                  <button
                    aria-label={`Remove ${vehicle.name}`}
                    onClick={() => {
                      if (
                        !window.confirm(`Remove ${vehicle.name} from this job?`)
                      )
                        return
                      setDraft({
                        ...draft,
                        vehicles: draft.vehicles.filter(
                          (item) => item.id !== vehicle.id,
                        ),
                      })
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <footer>
                <strong>Total vehicle cost</strong>
                <span>{formatCurrencyPrecise(vehicleTotal)}</span>
              </footer>
            </div>
          </div>
        </ResourceSection>
      )}

      {role === "Admin / Management" && (!focus || focus === "receipts") && (
        <ResourceSection
          number="4"
          icon={<ReceiptText size={17} />}
          title="Receipts & expenses"
          description="Admin-only receipt images and editable purchased-item lines."
          badge="ADMIN ONLY"
        >
          <input
            ref={fileRef}
            className="hidden-file"
            type="file"
            accept="image/*,.pdf"
            multiple
            onChange={(event) => addReceipt(event.target.files)}
          />
          <button
            className="receipt-drop"
            onClick={() => fileRef.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              addReceipt(event.dataTransfer.files)
            }}
          >
            <Upload size={21} />
            <strong>Upload receipt images or PDFs</strong>
            <span>
              Home Depot, Lowe's, or any supplier · Multiple files supported
            </span>
          </button>
          <div className="receipt-cards">
            {draft.receipts.map((receipt) => (
              <div key={receipt.id}>
                {receipt.status === "Processing" ? (
                  <LoaderCircle className="processing-spinner" size={18} />
                ) : (
                  <FileImage size={18} />
                )}
                <span>
                  <strong>{receipt.fileName}</strong>
                  <small>
                    {receipt.store} · {receipt.date} · {receipt.status}
                  </small>
                </span>
                <em>{formatCurrencyPrecise(totalReceipt(receipt))}</em>
                {receipt.previewUrl && (
                  <button
                    aria-label={`Preview ${receipt.fileName}`}
                    onClick={() =>
                      window.open(receipt.previewUrl, "_blank", "noopener")
                    }
                  >
                    <Eye size={14} />
                  </button>
                )}
                <button
                  aria-label={`Delete ${receipt.fileName}`}
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Delete ${receipt.fileName} and its extracted items?`,
                      )
                    )
                      return
                    setDraft({
                      ...draft,
                      receipts: draft.receipts.filter(
                        (item) => item.id !== receipt.id,
                      ),
                    })
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <div className="extraction-note">
            <Check size={14} />
            <span>
              Automatic receipt reading is not connected yet. Type the items from
              the receipt below, then save.
            </span>
          </div>
          <ReceiptLines
            receipts={draft.receipts}
            onChange={(receipts) => setDraft({ ...draft, receipts })}
          />
        </ResourceSection>
      )}

      <div className="resource-save">
        <span>Changes are saved to this job.</span>
        <button
          className="button primary"
          onClick={() => {
            const saved = {
              ...draft,
              receipts: draft.receipts.map((receipt) => ({
                ...receipt,
                status: "Saved" as const,
              })),
            }
            setDraft(saved)
            onSave(saved, "Job resources and costs saved")
          }}
        >
          <Save size={15} /> Save Resources & Costs
        </button>
      </div>
      {adding && (
        <AddResourceDialog
          type={adding}
          onClose={() => setAdding(null)}
          onEquipment={(items) => {
            setDraft({ ...draft, equipment: [...draft.equipment, ...items] })
            setAdding(null)
          }}
          onMaterial={(item) => {
            setDraft({ ...draft, materials: [...draft.materials, item] })
            setAdding(null)
          }}
        />
      )}
    </div>
  )
}
