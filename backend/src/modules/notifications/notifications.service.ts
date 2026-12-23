import type { Db } from "../../lib/prisma.js"

type NewNotification = { title: string; message: string; type: string; recordType?: string; recordId?: string }

export async function notifyUsers(db: Db, userIds: string[], notification: NewNotification) {
  const unique = [...new Set(userIds)]
  if (!unique.length) return
  await db.notification.createMany({ data: unique.map((userId) => ({ userId, ...notification })) })
}

/** Every active admin, e.g. for vehicle-check problems. */
export async function notifyAdmins(db: Db, notification: NewNotification) {
  const admins = await db.user.findMany({ where: { role: "admin", status: "active" }, select: { id: true } })
  await notifyUsers(db, admins.map((a) => a.id), notification)
}
