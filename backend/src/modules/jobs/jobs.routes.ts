import { Router } from "express"
import { z } from "zod"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import * as jobs from "./jobs.service.js"
import { createJobSchema, listJobsQuery, progressSchema, stageChangeSchema, updateJobSchema } from "./jobs.schemas.js"

export const jobsRouter = Router()
/** uuid or job number such as GTR-1048 */
const idParam = z.object({ id: z.string().min(1).max(64) })

jobsRouter.get("/", authorize(...STAFF), async (req, res) => {
  res.json(await jobs.listJobs(currentUser(req), listJobsQuery.parse(req.query)))
})

jobsRouter.post("/", authorize(...STAFF), async (req, res) => {
  res.status(201).json({ data: await jobs.createJob(currentUser(req), createJobSchema.parse(req.body)) })
})

// Any role; technicians, subcontractors and clients only reach their own jobs (404 otherwise).
jobsRouter.get("/:id", async (req, res) => {
  res.json({ data: await jobs.getJob(currentUser(req), idParam.parse(req.params).id) })
})

jobsRouter.patch("/:id", authorize(...STAFF), async (req, res) => {
  res.json({ data: await jobs.updateJob(currentUser(req), idParam.parse(req.params).id, updateJobSchema.parse(req.body)) })
})

jobsRouter.patch("/:id/stage", authorize(...STAFF), async (req, res) => {
  const { stageId } = stageChangeSchema.parse(req.body)
  res.json({ data: await jobs.changeStage(currentUser(req), idParam.parse(req.params).id, stageId) })
})

jobsRouter.post("/:id/complete", authorize(...STAFF), async (req, res) => {
  res.json({ data: await jobs.completeJob(currentUser(req), idParam.parse(req.params).id) })
})

jobsRouter.post("/:id/progress", authorize("technician", "subcontractor"), async (req, res) => {
  const { note } = progressSchema.parse(req.body)
  res.status(201).json({ data: await jobs.addProgress(currentUser(req), idParam.parse(req.params).id, note) })
})

jobsRouter.get("/:id/activity", authorize(...STAFF), async (req, res) => {
  res.json({ data: await jobs.getJobActivity(currentUser(req), idParam.parse(req.params).id) })
})
