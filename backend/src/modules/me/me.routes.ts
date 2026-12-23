import { Router } from "express"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize } from "../../middleware/authorize.js"
import { listJobs } from "../jobs/jobs.service.js"
import { listJobsQuery } from "../jobs/jobs.schemas.js"

/** Portal endpoints: the signed-in user's own records. Profile lives under /auth/me. */
export const meRouter = Router()

meRouter.get("/jobs", authorize("technician", "subcontractor", "client"), async (req, res) => {
  res.json(await listJobs(currentUser(req), listJobsQuery.parse(req.query)))
})
