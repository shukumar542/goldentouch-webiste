import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { readReceipt } from "../../lib/receiptReader.js"
import { saveFile, signedUrl, upload } from "../../lib/storage.js"
import type { AuthUser } from "../../types/express.js"
import { badRequest, notFound, unprocessable } from "../../utils/AppError.js"
import { formatJobNumber, isoDate, money, parseJobNumber } from "../../utils/format.js"
import { idOrCode } from "../../utils/lookup.js"
import { recordAudit } from "../audit/audit.service.js"

/**
 * Purchase spreadsheet: admin sees every subcontractor's rows, a subcontractor
 * only their own (they must not see what others buy or are paid).
 */
export const subcontractorSheetRouter = Router()
subcontractorSheetRouter.use(authorize("admin", "subcontractor"))

const receiptInclude = {
  subcontractor: { select: { id: true, code: true } },
  purchases: { include: { job: { select: { number: true } } }, orderBy: { position: "asc" } },
} satisfies Prisma.SubcontractorReceiptInclude
type ReceiptWithPurchases = Prisma.SubcontractorReceiptGetPayload<{ include: typeof receiptInclude }>

function toSheet(receipts: ReceiptWithPurchases[]) {
  return {
    receipts: receipts.map((r) => ({
      id: r.id,
      subcontractorId: r.subcontractor.id,
      subcontractorCode: r.subcontractor.code,
      fileName: r.fileName,
      store: r.store,
      purchaseDate: isoDate(r.purchaseDate),
      status: r.status === "Reading" ? "Reading" : "Read",
      previewUrl: signedUrl(r.storageKey),
    })),
    purchases: receipts.flatMap((r) =>
      r.purchases.map((p) => ({
        id: p.id,
        receiptId: r.id,
        subcontractorId: r.subcontractor.id,
        item: p.item,
        quantity: money(p.quantity),
        unitPrice: money(p.unitPrice),
        jobNumber: p.job ? formatJobNumber(p.job.number) : "",
      })),
    ),
  }
}

/** The subcontractor a request acts for: a subcontractor login is always itself. */
async function resolveSubcontractor(user: AuthUser, value: string | undefined) {
  if (user.role === "subcontractor") {
    if (!user.subcontractorId) throw notFound("Subcontractor")
    return prisma.subcontractor.findUniqueOrThrow({ where: { id: user.subcontractorId } })
  }
  if (!value) return null
  const sub = await prisma.subcontractor.findFirst({ where: idOrCode(value) })
  if (!sub) throw notFound("Subcontractor")
  return sub
}

subcontractorSheetRouter.get("/", async (req, res) => {
  const user = currentUser(req)
  const { subcontractor } = z.object({ subcontractor: z.string().optional() }).parse(req.query)
  const sub = await resolveSubcontractor(user, subcontractor)
  const receipts = await prisma.subcontractorReceipt.findMany({
    where: sub ? { subcontractorId: sub.id } : {},
    include: receiptInclude,
    orderBy: [{ purchaseDate: "desc" }, { createdAt: "desc" }],
  })
  res.json({ data: toSheet(receipts) })
})

/** multipart: files[], subcontractor (admin only). Each file is read and its lines become rows. */
subcontractorSheetRouter.post("/receipts", upload.array("files", 20), async (req, res) => {
  const user = currentUser(req)
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  if (!files.length) throw badRequest("Choose at least one receipt")
  const sub = await resolveSubcontractor(user, z.object({ subcontractor: z.string().optional() }).parse(req.body).subcontractor)
  if (!sub) throw badRequest("Choose a subcontractor")

  const today = new Date().toISOString().slice(0, 10)
  const ids: string[] = []
  for (const file of files) {
    const storageKey = await saveFile("subcontractor-receipts", file)
    const result = await readReceipt(file.originalname, sub.trade, today)
    const receipt = await prisma.subcontractorReceipt.create({
      data: {
        subcontractorId: sub.id,
        fileName: file.originalname,
        fileType: file.mimetype,
        storageKey,
        store: result.store,
        purchaseDate: new Date(result.purchaseDate),
        status: "Read",
        uploadedById: user.id,
        purchases: {
          create: result.lines.map((line, position) => ({ ...line, subcontractorId: sub.id, position })),
        },
      },
    })
    ids.push(receipt.id)
  }
  await recordAudit(prisma, {
    userId: user.id,
    action: `${files.length} receipt(s) uploaded for ${sub.name}`,
    category: "Expense",
    recordType: "Subcontractor",
    recordId: sub.id,
  })
  const created = await prisma.subcontractorReceipt.findMany({ where: { id: { in: ids } }, include: receiptInclude })
  res.status(201).json({ data: toSheet(created), meta: { simulatedOcr: true } })
})

/** Link a row to a job number ("" clears it). A subcontractor may only use their own jobs. */
subcontractorSheetRouter.patch("/purchases/:id", async (req, res) => {
  const user = currentUser(req)
  const { job } = z.object({ job: z.string().trim().max(20) }).parse(req.body)
  const purchase = await prisma.subcontractorPurchase.findFirst({
    where: { id: z.string().uuid().parse(req.params.id), ...(user.role === "subcontractor" && { subcontractorId: user.subcontractorId ?? undefined }) },
  })
  if (!purchase) throw notFound("Purchase")

  let jobId: string | null = null
  if (job) {
    const number = parseJobNumber(job)
    const found =
      number !== null &&
      (await prisma.job.findFirst({
        where: { number, ...(user.role === "subcontractor" && { subcontractors: { some: { subcontractorId: purchase.subcontractorId } } }) },
      }))
    if (!found) throw unprocessable(user.role === "subcontractor" ? `${job} is not one of your jobs` : `Job ${job} does not exist`)
    jobId = found.id
  }
  await prisma.subcontractorPurchase.update({ where: { id: purchase.id }, data: { jobId } })
  const receipt = await prisma.subcontractorReceipt.findUniqueOrThrow({ where: { id: purchase.receiptId }, include: receiptInclude })
  res.json({ data: toSheet([receipt]).purchases.find((p) => p.id === purchase.id) })
})
