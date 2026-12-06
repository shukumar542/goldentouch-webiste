import type {
  DryLog,
  DryLogLevel,
  EnvironmentReading,
  MoistureReading,
} from "@/types/dryLog"

// Demo dry log built from the client's sample "Daily Drying Logs" report,
// attached to job GTR-1037 (completed water job, technician J. Foster).

const days = ["2025-12-15", "2025-12-16", "2025-12-17", "2025-12-18", "2025-12-19", "2025-12-20"]

/** Whole-property readings from the sample: [outT, outRH, inT, inRH, gpp, dehumidifier]. */
const property: [number, number, number, number, number, string][] = [
  [42, 68, 68, 62, 64, "Active (Initial Setup)"],
  [40, 65, 70, 52, 57, "Active (Drying Phase)"],
  [38, 60, 71, 44, 48, "Active (Drying Phase)"],
  [41, 58, 72, 38, 42, "Active (Stabilization)"],
  [43, 55, 71, 33, 36, "Active (Final Phase)"],
  [39, 52, 70, 30, 32, "Complete / Equipment Removal"],
]

/** Each room differs a little from the property average (inside temp °F, inside RH %). */
const environmentFor = (roomId: string, tempOffset: number, rhOffset: number): EnvironmentReading[] =>
  property.map(([outT, outRh, inT, inRh, gpp, dehu], day) => ({
    id: `${roomId}-env-${day + 1}`,
    date: days[day],
    outsideTemp: String(outT),
    outsideRh: String(outRh),
    insideTemp: String(inT + tempOffset),
    insideRh: String(inRh + rhOffset),
    insideGpp: String(gpp + rhOffset),
    dehumidifierStatus: dehu,
  }))

const moistureFor = (roomId: string, material: string, readings: [number, string][]): MoistureReading[] =>
  readings.map(([moisture, status], day) => ({
    id: `${roomId}-mst-${day + 1}`,
    date: days[day],
    material,
    moisture: moisture.toFixed(1),
    status,
  }))

type SeedRoom = [name: string, equipment: string, material: string, readings: [number, string][], tempOffset: number, rhOffset: number]

const seedLevels: [string, SeedRoom[]][] = [
  ["Basement", [
    ["Hallway", "1 LGR Dehumidifier, 2 Air Movers", "Drywall / Baseboard", [[28.5, "High Moisture Detected"], [23, "Active Drying"], [18.2, "Progressing"], [14.8, "Near Goal"], [12.4, "Drying Goal Met"], [11.2, "Target Achieved (Dry)"]], -2, 3],
    ["Laundry Room", "1 Air Mover, 1 Dehumidifier Duct", "Concrete Floor / Drywall", [[32, "Saturated Area"], [25.4, "Active Drying"], [19.8, "Progressing"], [15.2, "Near Goal"], [13, "Drying Goal Met"], [11.5, "Target Achieved (Dry)"]], -3, 5],
    ["Bathroom", "1 Compact Air Mover", "Tile / Backerboard", [[26, "Moisture Bound"], [21.5, "Active Drying"], [17, "Progressing"], [14, "Drying Goal Met"], [12.1, "Drying Goal Met"], [10.8, "Target Achieved (Dry)"]], -1, 4],
    ["Bedroom", "2 Air Movers, 1 LGR Dehumidifier", "Carpet Subfloor / Drywall", [[29, "Elevated Moisture"], [22.8, "Active Drying"], [17.9, "Progressing"], [14.5, "Near Goal"], [12.6, "Drying Goal Met"], [11, "Target Achieved (Dry)"]], -2, 2],
    ["Living Area", "3 Axial Air Movers, 1 Commercial Dehumidifier", "Drywall / Wood Framing", [[30.5, "Significant Moisture"], [24.2, "Active Drying"], [18.6, "Progressing"], [15, "Near Goal"], [12.8, "Drying Goal Met"], [11.4, "Target Achieved (Dry)"]], -1, 3],
    ["Kitchen / Utility Area", "2 Air Movers, 1 HEPA Air Scrubber", "Under-cabinet Subfloor / Wall", [[31.2, "High Saturation"], [24.8, "Active Drying"], [19, "Progressing"], [14.9, "Near Goal"], [12.5, "Drying Goal Met"], [11.1, "Target Achieved (Dry)"]], -2, 4],
  ]],
  ["1st Floor", [
    ["Entry & Foyer", "1 Air Mover", "Hardwood Floor / Trim", [[24, "Elevated Moisture"], [19.5, "Active Drying"], [16, "Progressing"], [13.8, "Drying Goal Met"], [12, "Drying Goal Met"], [10.5, "Target Achieved (Dry)"]], 0, 0],
    ["Living Room", "3 Air Movers, 1 LGR Dehumidifier", "Hardwood / Baseboard", [[27.5, "Water Impacted"], [21.8, "Active Drying"], [17.2, "Progressing"], [14.1, "Near Goal"], [12.2, "Drying Goal Met"], [10.9, "Target Achieved (Dry)"]], 1, -1],
    ["Kitchen & Dining", "2 Low Profile Air Movers", "Subfloor / Toe-kick", [[26.8, "Moisture Trapped"], [21, "Active Drying"], [16.5, "Progressing"], [13.9, "Drying Goal Met"], [11.8, "Drying Goal Met"], [10.6, "Target Achieved (Dry)"]], 1, 0],
    ["Hallway & Stairwell", "1 Air Mover", "Drywall / Wood Step", [[23.5, "Elevated Moisture"], [18.8, "Active Drying"], [15.5, "Progressing"], [13.2, "Drying Goal Met"], [11.6, "Drying Goal Met"], [10.4, "Target Achieved (Dry)"]], 0, -1],
  ]],
  ["2nd Floor", [
    ["Master Bedroom (Bedroom 1)", "2 Air Movers, 1 Dehumidifier", "Subfloor / Drywall Wall", [[25, "Elevated Moisture"], [20.2, "Active Drying"], [16.4, "Progressing"], [13.5, "Drying Goal Met"], [11.9, "Drying Goal Met"], [10.8, "Target Achieved (Dry)"]], 2, -2],
    ["Bedroom 2", "1 Air Mover", "Carpet Pad / Drywall", [[22.5, "Moderate Moisture"], [18, "Active Drying"], [15.1, "Progressing"], [13, "Drying Goal Met"], [11.4, "Drying Goal Met"], [10.2, "Target Achieved (Dry)"]], 2, -3],
    ["Bedroom 3", "1 Air Mover", "Carpet Pad / Drywall", [[23, "Moderate Moisture"], [18.4, "Active Drying"], [15.3, "Progressing"], [13.2, "Drying Goal Met"], [11.5, "Drying Goal Met"], [10.3, "Target Achieved (Dry)"]], 2, -3],
    ["Main Bathroom (Bathroom 1)", "1 Compact Air Mover", "Tile / Vanity Subfloor", [[27, "High Moisture Detected"], [21.2, "Active Drying"], [16.8, "Progressing"], [13.7, "Drying Goal Met"], [12, "Drying Goal Met"], [10.7, "Target Achieved (Dry)"]], 1, 2],
    ["Ensuite Bathroom (Bathroom 2)", "1 Compact Air Mover", "Tile / Baseboard", [[25.5, "Elevated Moisture"], [20, "Active Drying"], [16.1, "Progressing"], [13.4, "Drying Goal Met"], [11.7, "Drying Goal Met"], [10.5, "Target Achieved (Dry)"]], 1, 1],
    ["Hallway & Landing", "1 Air Mover", "Drywall / Hardwood", [[22, "Moderate Moisture"], [17.6, "Active Drying"], [14.8, "Near Goal"], [12.8, "Drying Goal Met"], [11.2, "Drying Goal Met"], [10.1, "Target Achieved (Dry)"]], 2, -2],
  ]],
]

const levels: DryLogLevel[] = seedLevels.map(([name, rooms], levelIndex) => ({
  id: `seed-lvl-${levelIndex + 1}`,
  name,
  rooms: rooms.map(([roomName, equipment, material, readings, tempOffset, rhOffset], roomIndex) => {
    const id = `seed-room-${levelIndex + 1}-${roomIndex + 1}`
    return {
      id,
      name: roomName,
      equipment,
      environment: environmentFor(id, tempOffset, rhOffset),
      moisture: moistureFor(id, material, readings),
    }
  }),
}))

export const seedDryLogs: DryLog[] = [
  {
    jobId: "GTR-1037",
    content: {
      info: {
        insuredName: "George Bennett",
        claimNumber: "LM-1042119",
        homePhone: "(770) 555-0160",
        policyNumber: "HO-19-1042119",
        propertyAddress: "445 Cherokee Ave SE, Atlanta, GA",
        leadTechnician: "Jamie Foster",
        mitigationStart: "2025-12-15",
        mitigationEnd: "2025-12-20",
        goalMin: "10",
        goalMax: "14",
      },
      levels,
    },
    updatedAt: "2025-12-20T17:30:00.000Z",
    updatedBy: "Jamie Foster",
    versions: [],
  },
]
