import { useState } from "react"
import { Plus, Search, X } from "lucide-react"
import { equipmentOptions, materialOptions } from "@/data/resourceOptions"
import type { EquipmentItem, MaterialItem } from "@/types/resources"

export function AddResourceDialog({
  type,
  onClose,
  onEquipment,
  onMaterial,
}: {
  type: "equipment" | "material"
  onClose: () => void
  onEquipment: (items: EquipmentItem[]) => void
  onMaterial: (item: MaterialItem) => void
}) {
  const [name, setName] = useState(
    type === "equipment" ? equipmentOptions[0] : materialOptions[0][1],
  )
  const [category, setCategory] =
    useState<MaterialItem["category"]>("Mitigation")
  const [quantity, setQuantity] = useState(1)
  const [days, setDays] = useState(1)
  const [cost, setCost] = useState(0)
  const [search, setSearch] = useState("")
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([
    equipmentOptions[0],
  ])
  return (
    <div className="resource-dialog-layer">
      <button className="drawer-scrim" aria-label="Close" onClick={onClose} />
      <div className="resource-dialog">
        <div>
          <h3>Add {type}</h3>
          <button onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        {type === "equipment" ? (
          <div className="equipment-multi-select">
            <label>
              Search equipment
              <span>
                <Search size={14} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search the equipment list"
                />
              </span>
            </label>
            <div>
              {equipmentOptions
                .filter((item) =>
                  item.toLowerCase().includes(search.toLowerCase()),
                )
                .map((item) => (
                  <label key={item}>
                    <input
                      type="checkbox"
                      checked={selectedEquipment.includes(item)}
                      onChange={() =>
                        setSelectedEquipment((current) =>
                          current.includes(item)
                            ? current.filter((entry) => entry !== item)
                            : [...current, item],
                        )
                      }
                    />
                    {item}
                  </label>
                ))}
            </div>
            <small>{selectedEquipment.length} selected</small>
          </div>
        ) : (
          <>
            <label>
              Category
              <select
                value={category}
                onChange={(event) => {
                  const nextCategory = event.target
                    .value as MaterialItem["category"]
                  setCategory(nextCategory)
                  setName(
                    materialOptions.find(
                      (item) => item[0] === nextCategory,
                    )?.[1] || "",
                  )
                }}
              >
                <option>Mitigation</option>
                <option>Rebuild</option>
                <option>Tools</option>
                <option>Contents</option>
                <option>Cleaning</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Search materials
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${category.toLowerCase()}`}
              />
            </label>
            <label>
              Subcategory
              <select
                value={name}
                onChange={(event) => setName(event.target.value)}
              >
                {materialOptions
                  .filter(
                    (item) =>
                      item[0] === category &&
                      item[1].toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((item) => (
                    <option key={item[1]}>{item[1]}</option>
                  ))}
              </select>
            </label>
          </>
        )}
        <label>
          Quantity
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
          />
        </label>
        {type === "equipment" && (
          <label>
            Days used
            <input
              type="number"
              min="1"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            />
          </label>
        )}
        <label>
          {type === "equipment" ? "Cost per day" : "Unit cost"}
          <input
            type="number"
            min="0"
            value={cost}
            onChange={(event) => setCost(Number(event.target.value))}
          />
        </label>
        <button
          className="button primary"
          disabled={type === "equipment" && selectedEquipment.length === 0}
          onClick={() =>
            type === "equipment"
              ? onEquipment(
                  selectedEquipment.map((equipment, index) => ({
                    id: `EQ-${Date.now()}-${index}`,
                    name: equipment,
                    quantity,
                    daysUsed: days,
                    dailyCost: cost,
                  })),
                )
              : onMaterial({
                  id: `MT-${Date.now()}`,
                  category,
                  subCategory: name,
                  quantity,
                  unit: "each",
                  unitCost: cost,
                })
          }
        >
          <Plus size={14} /> Add to Job
        </button>
      </div>
    </div>
  )
}
