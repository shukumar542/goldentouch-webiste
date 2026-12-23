import { useCallback, useEffect, useRef, useState } from "react"
import { api, errorMessage } from "@/api/client"
import { toDryLog } from "@/api/adapters"
import type { ApiDryLog } from "@/api/types"
import { createDryLog, sameContent } from "@/lib/dryLog"
import type { Client } from "@/types/client"
import type { DryLog, DryLogContent } from "@/types/dryLog"
import type { Job } from "@/types/job"

const SAVE_DELAY_MS = 600

/**
 * One dry log per job, saved to the backend (/dry-logs). Edits update the
 * screen at once and are sent after a short pause (debounced per job).
 * `storageOk` is false while the last save failed.
 */
export function useDryLogs({ enabled, onError }: { enabled: boolean; onError?: (message: string) => void }) {
  const [logs, setLogs] = useState<Record<string, DryLog>>({})
  const [storageOk, setStorageOk] = useState(true)
  const timers = useRef<Record<string, number>>({})
  const pending = useRef<Record<string, DryLogContent>>({})

  const put = (log: ApiDryLog) => setLogs((current) => ({ ...current, [log.jobId]: toDryLog(log) }))

  const reload = useCallback(async () => {
    const rows = await api.get<ApiDryLog[]>("/dry-logs")
    setLogs(Object.fromEntries(rows.map((row) => [row.jobId, toDryLog(row)])))
  }, [])

  useEffect(() => {
    if (enabled) reload().catch((error) => onError?.(errorMessage(error)))
  }, [enabled, reload]) // eslint-disable-line react-hooks/exhaustive-deps

  const flush = async (jobId: string) => {
    const content = pending.current[jobId]
    if (!content) return
    delete pending.current[jobId]
    try {
      await api.put<ApiDryLog>(`/dry-logs/${jobId}`, { content })
      setStorageOk(true)
    } catch (error) {
      setStorageOk(false)
      onError?.(`Dry log not saved: ${errorMessage(error)}`)
    }
  }

  const create = (job: Job, client: Client | undefined, user: string) => {
    if (logs[job.id]) return
    const draft = createDryLog(job, client, user)
    setLogs((current) => ({ ...current, [job.id]: draft }))
    api
      .post<ApiDryLog>(`/dry-logs/${job.id}`, { content: draft.content })
      .then(put)
      .catch((error) => {
        onError?.(errorMessage(error))
        reload().catch(() => undefined)
      })
  }

  const updateContent = (jobId: string, content: DryLogContent, user: string) => {
    setLogs((current) => {
      const log = current[jobId]
      return log ? { ...current, [jobId]: { ...log, content, updatedAt: new Date().toISOString(), updatedBy: user } } : current
    })
    pending.current[jobId] = content
    window.clearTimeout(timers.current[jobId])
    timers.current[jobId] = window.setTimeout(() => void flush(jobId), SAVE_DELAY_MS)
  }

  /** Saves a snapshot unless it equals the latest one. Returns true when a snapshot is taken. */
  const saveVersion = (jobId: string, _user: string, note: string) => {
    const log = logs[jobId]
    if (!log) return false
    const latest = log.versions[0]
    if (latest && sameContent(latest.content, log.content)) return false
    window.clearTimeout(timers.current[jobId])
    void flush(jobId)
      .then(() => api.post<ApiDryLog>(`/dry-logs/${jobId}/versions`, { note }))
      .then((saved) => saved && put(saved))
      .catch((error) => onError?.(errorMessage(error)))
    return true
  }

  /** Restores a snapshot; the server keeps the current state as a version first. */
  const restoreVersion = (jobId: string, versionId: string, _user?: string) => {
    window.clearTimeout(timers.current[jobId])
    delete pending.current[jobId]
    api
      .post<ApiDryLog>(`/dry-logs/${jobId}/versions/${versionId}/restore`)
      .then((saved) => saved && put(saved))
      .catch((error) => onError?.(errorMessage(error)))
  }

  return { logs, storageOk, create, updateContent, saveVersion, restoreVersion }
}

export type DryLogsState = ReturnType<typeof useDryLogs>
