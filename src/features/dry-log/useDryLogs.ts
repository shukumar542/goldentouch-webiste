import { useEffect, useState } from "react"
import { seedDryLogs } from "@/data/dryLogs"
import { createDryLog, newId, sameContent } from "@/lib/dryLog"
import type { Client } from "@/types/client"
import type { DryLog, DryLogContent } from "@/types/dryLog"
import type { Job } from "@/types/job"

// Frontend-only persistence: dry logs auto-save to this browser's storage so
// work survives a reload. The backend phase replaces this with API calls.
const STORAGE_KEY = "gtr.dryLogs.v1"
const MAX_VERSIONS = 30

const load = (): Record<string, DryLog> => {
  const seeded = Object.fromEntries(seedDryLogs.map((log) => [log.jobId, log]))
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved ? { ...seeded, ...(JSON.parse(saved) as Record<string, DryLog>) } : seeded
  } catch {
    return seeded
  }
}

/** One dry log per job, auto-saved, with version history. */
export function useDryLogs() {
  const [logs, setLogs] = useState<Record<string, DryLog>>(load)
  const [storageOk, setStorageOk] = useState(true)

  // Auto-save shortly after the last change.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs))
        setStorageOk(true)
      } catch {
        setStorageOk(false)
      }
    }, 400)
    return () => window.clearTimeout(timer)
  }, [logs])

  const create = (job: Job, client: Client | undefined, user: string) =>
    setLogs((current) =>
      current[job.id] ? current : { ...current, [job.id]: createDryLog(job, client, user) },
    )

  const updateContent = (jobId: string, content: DryLogContent, user: string) =>
    setLogs((current) => {
      const log = current[jobId]
      if (!log) return current
      return {
        ...current,
        [jobId]: { ...log, content, updatedAt: new Date().toISOString(), updatedBy: user },
      }
    })

  /** Saves a snapshot unless it is identical to the latest one. Returns true when saved. */
  const saveVersion = (jobId: string, user: string, note: string) => {
    const log = logs[jobId]
    if (!log) return false
    const latest = log.versions[0]
    if (latest && sameContent(latest.content, log.content)) return false
    setLogs((current) => ({
      ...current,
      [jobId]: {
        ...log,
        versions: [
          { id: newId("ver"), savedAt: new Date().toISOString(), savedBy: user, note, content: log.content },
          ...log.versions,
        ].slice(0, MAX_VERSIONS),
      },
    }))
    return true
  }

  /** Restores a snapshot; the current state is kept as a version first. */
  const restoreVersion = (jobId: string, versionId: string, user: string) => {
    const log = logs[jobId]
    const version = log?.versions.find((item) => item.id === versionId)
    if (!log || !version) return
    const latest = log.versions[0]
    const backup =
      latest && sameContent(latest.content, log.content)
        ? []
        : [{ id: newId("ver"), savedAt: new Date().toISOString(), savedBy: user, note: "Before restore", content: log.content }]
    setLogs((current) => ({
      ...current,
      [jobId]: {
        ...log,
        content: version.content,
        updatedAt: new Date().toISOString(),
        updatedBy: user,
        versions: [...backup, ...log.versions].slice(0, MAX_VERSIONS),
      },
    }))
  }

  return { logs, storageOk, create, updateContent, saveVersion, restoreVersion }
}

export type DryLogsState = ReturnType<typeof useDryLogs>
