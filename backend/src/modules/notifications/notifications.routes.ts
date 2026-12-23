import { Router } from "express"
import { currentUser } from "../../middleware/authenticate.js"
import { prisma } from "../../lib/prisma.js"

/** Mounted under /me/notifications — every role has its own inbox. */
export const notificationsRouter = Router()

notificationsRouter.get("/", async (req, res) => {
  const rows = await prisma.notification.findMany({
    where: { userId: currentUser(req).id },
    orderBy: { createdAt: "desc" },
    take: 100,
  })
  res.json({
    data: rows.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      recordType: n.recordType,
      recordId: n.recordId,
      read: n.readAt !== null,
      createdAt: n.createdAt,
    })),
  })
})

notificationsRouter.post("/read", async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: currentUser(req).id, readAt: null }, data: { readAt: new Date() } })
  res.status(204).end()
})
