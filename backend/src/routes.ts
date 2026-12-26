import { Router } from "express"
import { env } from "./config/env.js"
import { authenticate } from "./middleware/authenticate.js"
import { auditRouter } from "./modules/audit/audit.routes.js"
import { authRouter } from "./modules/auth/auth.routes.js"
import { clientsRouter } from "./modules/clients/clients.routes.js"
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js"
import { documentsRouter, publicSignRouter, templatesRouter } from "./modules/documents/documents.routes.js"
import { dryLogsRouter } from "./modules/dry-logs/dry-logs.routes.js"
import { estimatesRouter } from "./modules/estimates/estimates.routes.js"
import { eventsRouter } from "./modules/events/events.routes.js"
import { jobsRouter } from "./modules/jobs/jobs.routes.js"
import { meRouter } from "./modules/me/me.routes.js"
import { notificationsRouter } from "./modules/notifications/notifications.routes.js"
import { paymentsRouter } from "./modules/payments/payments.routes.js"
import { photosRouter } from "./modules/photos/photos.routes.js"
import { pipelineStagesRouter } from "./modules/pipeline-stages/pipeline-stages.routes.js"
import { resourcesRouter } from "./modules/resources/resources.routes.js"
import { settingsRouter } from "./modules/settings/settings.routes.js"
import { subcontractorSheetRouter } from "./modules/subcontractor-sheet/subcontractor-sheet.routes.js"
import { subcontractorsRouter } from "./modules/subcontractors/subcontractors.routes.js"
import { usersRouter } from "./modules/users/users.routes.js"
import { vehicleChecksRouter } from "./modules/vehicle-checks/vehicle-checks.routes.js"

/** Everything under /api/v1. Public: /auth (login, password reset) and /sign/:token (e-sign link). */
export const apiRouter = Router()

apiRouter.use("/auth", authRouter)
apiRouter.use("/sign", publicSignRouter)

apiRouter.use(authenticate)
/** Which outside services are connected, so the UI can word its messages honestly. */
apiRouter.get("/status", (_req, res) => {
  res.json({ data: { email: env.mailEnabled } })
})
apiRouter.use("/me/notifications", notificationsRouter)
apiRouter.use("/me", meRouter)
apiRouter.use("/users", usersRouter)
apiRouter.use("/clients", clientsRouter)
apiRouter.use("/subcontractors", subcontractorsRouter)
apiRouter.use("/pipeline-stages", pipelineStagesRouter)
apiRouter.use("/jobs", jobsRouter)
apiRouter.use("/job-resources", resourcesRouter)
apiRouter.use("/dry-logs", dryLogsRouter)
apiRouter.use("/estimates", estimatesRouter)
apiRouter.use("/job-payments", paymentsRouter)
apiRouter.use("/photos", photosRouter)
apiRouter.use("/documents", documentsRouter)
apiRouter.use("/document-templates", templatesRouter)
apiRouter.use("/events", eventsRouter)
apiRouter.use("/subcontractor-sheet", subcontractorSheetRouter)
apiRouter.use("/vehicle-checks", vehicleChecksRouter)
apiRouter.use("/settings", settingsRouter)
apiRouter.use("/dashboard", dashboardRouter)
apiRouter.use("/audit-logs", auditRouter)
