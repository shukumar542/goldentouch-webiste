import { createHash, randomBytes } from "node:crypto"
import { Router } from "express"
import { z } from "zod"
import type { Prisma } from "../../generated/prisma/client.js"
import { env } from "../../config/env.js"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import { sendMail } from "../../lib/mailer.js"
import { prisma, type Db } from "../../lib/prisma.js"
import type { AuthUser } from "../../types/express.js"
import { badRequest, notFound, unprocessable } from "../../utils/AppError.js"
import { formatJobNumber, money, parseJobNumber } from "../../utils/format.js"
import { idOrCode } from "../../utils/lookup.js"
import { recordAudit } from "../audit/audit.service.js"

export const DOCUMENT_STATUSES = ["Draft", "Sent", "Viewed", "Signed", "Signed & Completed"] as const
type DocumentStatus = (typeof DOCUMENT_STATUSES)[number]
const SIGN_LINK_TTL_MS = 14 * 24 * 60 * 60 * 1000 // 14 days
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")

const include = {
  job: { select: { id: true, number: true, propertyAddress: true, client: { select: { id: true, name: true, email: true } } } },
} satisfies Prisma.DocumentInclude
type DocumentWithJob = Prisma.DocumentGetPayload<{ include: typeof include }>

const toDto = (d: DocumentWithJob) => ({
  id: d.id,
  code: d.code,
  name: d.name,
  jobId: d.job.id,
  jobNumber: formatJobNumber(d.job.number),
  client: d.job.client,
  template: d.templateName,
  content: d.content,
  recipient: d.recipient,
  status: d.status,
  sentAt: d.sentAt,
  viewedAt: d.viewedAt,
  signedAt: d.signedAt,
  signerName: d.signerName,
  signatureImage: d.signatureImage,
  createdAt: d.createdAt,
  updatedAt: d.updatedAt,
})

/** Status only moves forward: Draft → Sent → Viewed → Signed → Signed & Completed. */
function assertForward(from: string, to: DocumentStatus) {
  if (DOCUMENT_STATUSES.indexOf(to) < DOCUMENT_STATUSES.indexOf(from as DocumentStatus)) {
    throw unprocessable(`A document cannot go back from "${from}" to "${to}"`)
  }
}

const timestampsFor = (status: DocumentStatus, d: { sentAt: Date | null; viewedAt: Date | null; signedAt: Date | null }) => {
  const rank = DOCUMENT_STATUSES.indexOf(status)
  const now = new Date()
  return {
    sentAt: rank >= 1 ? (d.sentAt ?? now) : d.sentAt,
    viewedAt: rank >= 2 ? (d.viewedAt ?? now) : d.viewedAt,
    signedAt: rank >= 3 ? (d.signedAt ?? now) : d.signedAt,
  }
}

/** Fills {{Client_Name}}, {{Property_Address}}, {{Claim_Number}}, {{Estimate_Total}}. */
function fillTemplate(body: string, job: { propertyAddress: string; claimNumber: string; estimateAmount: Prisma.Decimal; client: { name: string } }) {
  const values: Record<string, string> = {
    Client_Name: job.client.name,
    Property_Address: job.propertyAddress,
    Claim_Number: job.claimNumber,
    Estimate_Total: `$${money(job.estimateAmount).toLocaleString("en-US")}`,
  }
  return body.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match)
}

async function findDocument(user: AuthUser, value: string, db: Db = prisma) {
  const doc = await db.document.findFirst({
    where: { AND: [idOrCode(value), user.role === "client" ? { job: { clientId: user.clientId ?? undefined }, status: { not: "Draft" } } : {}] },
    include,
  })
  if (!doc || (user.role === "client" && !user.clientId)) throw notFound("Document")
  return doc
}

async function setStatus(db: Db, actor: { id: string | null; name: string }, doc: DocumentWithJob, status: DocumentStatus, extra: Prisma.DocumentUpdateInput = {}) {
  assertForward(doc.status, status)
  const updated = await db.document.update({ where: { id: doc.id }, data: { status, ...timestampsFor(status, doc), ...extra }, include })
  if (updated.status !== doc.status) {
    await recordAudit(db, {
      userId: actor.id,
      action: `Document status changed to ${status}`,
      category: "E-Sign",
      recordType: "Job",
      recordId: doc.job.id,
      before: { document: doc.code, status: doc.status },
      after: { document: doc.code, status, by: actor.name },
    })
  }
  return updated
}

const signSchema = z.object({
  signerName: z.string().trim().min(1, "Type your full name").max(120),
  /** PNG data URL from the signature pad (optional when a typed signature is used). */
  signatureImage: z.string().max(500_000).regex(/^data:image\/png;base64,/).nullish(),
})

// ─── Signed-in routes (/documents, /document-templates) ──────

export const documentsRouter = Router()

documentsRouter.get("/", authorize(...STAFF, "client"), async (req, res) => {
  const user = currentUser(req)
  const { status, job } = z.object({ status: z.enum(DOCUMENT_STATUSES).optional(), job: z.string().optional() }).parse(req.query)
  const number = job ? parseJobNumber(job) : null
  const rows = await prisma.document.findMany({
    where: {
      status,
      ...(job && (number !== null ? { job: { number } } : { jobId: job })),
      // A client sees their own documents once they have been sent.
      ...(user.role === "client" && { job: { clientId: user.clientId ?? "00000000-0000-0000-0000-000000000000" }, status: status ?? { not: "Draft" } }),
    },
    include,
    orderBy: { createdAt: "desc" },
  })
  res.json({ data: rows.map(toDto) })
})

documentsRouter.get("/:id", authorize(...STAFF, "client"), async (req, res) => {
  res.json({ data: toDto(await findDocument(currentUser(req), String(req.params.id))) })
})

/** Generate from a template for a job. */
documentsRouter.post("/", authorize(...STAFF), async (req, res) => {
  const user = currentUser(req)
  const input = z
    .object({
      template: z.string().min(1).max(120),
      job: z.string().min(1).max(64),
      name: z.string().trim().max(200).optional(),
      recipient: z.string().trim().max(200).optional(),
      /** Edited text; defaults to the filled template. */
      content: z.string().max(50_000).optional(),
    })
    .parse(req.body)

  const doc = await prisma.$transaction(async (tx) => {
    const number = parseJobNumber(input.job)
    const job = await tx.job.findFirst({ where: number !== null ? { number } : { id: input.job }, include: { client: true } })
    if (!job) throw unprocessable("Job not found")
    const template = await tx.documentTemplate.findFirst({ where: { OR: [{ name: input.template }, ...(input.template.length === 36 ? [{ id: input.template }] : [])] } })
    if (!template) throw unprocessable("Template not found")
    const codes = await tx.document.findMany({ select: { code: true } })
    const next = Math.max(309, ...codes.map((c) => Number(c.code.replace(/\D/g, "")) || 0)) + 1
    const created = await tx.document.create({
      data: {
        code: `DOC-${next}`,
        name: input.name || `${template.name} — ${job.client.name}`,
        jobId: job.id,
        templateId: template.id,
        templateName: template.name,
        content: input.content ?? fillTemplate(template.body, job),
        recipient: input.recipient ?? job.client.email,
        createdById: user.id,
      },
      include,
    })
    await recordAudit(tx, { userId: user.id, action: "Document generated", category: "E-Sign", recordType: "Job", recordId: job.id, after: { document: created.code, template: template.name } })
    return created
  })
  res.status(201).json({ data: toDto(doc) })
})

documentsRouter.patch("/:id/status", authorize(...STAFF), async (req, res) => {
  const user = currentUser(req)
  const { status } = z.object({ status: z.enum(DOCUMENT_STATUSES) }).parse(req.body)
  const doc = await prisma.$transaction(async (tx) => setStatus(tx, user, await findDocument(user, String(req.params.id), tx), status))
  res.json({ data: toDto(doc) })
})

/**
 * Creates a signing link (valid 14 days) and emails it. Sending again creates a new link.
 * meta.emailSent says whether the mail server accepted it (false when SMTP is not configured).
 */
documentsRouter.post("/:id/send", authorize(...STAFF), async (req, res) => {
  const user = currentUser(req)
  const { recipient } = z.object({ recipient: z.string().trim().email().optional() }).parse(req.body ?? {})
  const token = randomBytes(32).toString("base64url")
  const doc = await prisma.$transaction(async (tx) => {
    const existing = await findDocument(user, String(req.params.id), tx)
    if (DOCUMENT_STATUSES.indexOf(existing.status as DocumentStatus) >= 3) throw badRequest("This document is already signed")
    const to = recipient ?? existing.recipient
    if (!to) throw badRequest("Add a recipient email first")
    const base = existing.status === "Draft" ? await setStatus(tx, user, existing, "Sent") : existing
    return tx.document.update({
      where: { id: base.id },
      data: { recipient: to, signTokenHash: sha256(token), signTokenExpires: new Date(Date.now() + SIGN_LINK_TTL_MS) },
      include,
    })
  })
  const emailSent = await sendMail({
    to: doc.recipient,
    subject: `Please sign: ${doc.name}`,
    text: `Hello ${doc.job.client.name},\n\nGolden Touch Restoration has sent you "${doc.name}" to review and sign:\n${env.APP_URL}/sign?token=${token}\n\nThe link is valid for 14 days.\n\nGolden Touch Restoration`,
  })
  res.json({ data: toDto(doc), meta: { emailSent, emailConfigured: env.mailEnabled } })
})

/** The client opened the document in the portal: Sent → Viewed. */
documentsRouter.post("/:id/view", authorize("client"), async (req, res) => {
  const user = currentUser(req)
  const doc = await prisma.$transaction(async (tx) => {
    const existing = await findDocument(user, String(req.params.id), tx)
    return existing.status === "Sent" ? setStatus(tx, user, existing, "Viewed") : existing
  })
  res.json({ data: toDto(doc) })
})

/** The signed-in client signs their own document from the portal. */
documentsRouter.post("/:id/sign", authorize("client"), async (req, res) => {
  const user = currentUser(req)
  const input = signSchema.parse(req.body)
  const doc = await prisma.$transaction(async (tx) => {
    const existing = await findDocument(user, String(req.params.id), tx)
    if (DOCUMENT_STATUSES.indexOf(existing.status as DocumentStatus) >= 3) throw badRequest("This document is already signed")
    return setStatus(tx, { id: user.id, name: input.signerName }, existing, "Signed & Completed", {
      signerName: input.signerName,
      signatureImage: input.signatureImage ?? null,
      signerIp: req.ip ?? null,
      signTokenHash: null,
    })
  })
  res.json({ data: toDto(doc) })
})

/** Placeholders a template may use; generateDocument fills them from the job. */
export const TEMPLATE_FIELDS = ["Client_Name", "Property_Address", "Claim_Number", "Estimate_Total"] as const

const toTemplateDto = (t: { id: string; name: string; body: string; updatedAt: Date }) => ({
  id: t.id,
  name: t.name,
  body: t.body,
  fields: new Set(t.body.match(/\{\{\w+\}\}/g) ?? []).size,
  updatedAt: t.updatedAt,
})

const templateSchema = z
  .object({
    name: z.string().trim().min(1, "Template name is required").max(120),
    body: z.string().trim().min(1, "Template text is required").max(50_000),
  })
  .refine(
    ({ body }) => (body.match(/\{\{(\w+)\}\}/g) ?? []).every((m) => (TEMPLATE_FIELDS as readonly string[]).includes(m.slice(2, -2))),
    { message: `Unknown field. Use only ${TEMPLATE_FIELDS.map((f) => `{{${f}}}`).join(", ")}`, path: ["body"] },
  )

export const templatesRouter = Router()
templatesRouter.use(authorize(...STAFF))
templatesRouter.get("/", async (_req, res) => {
  const rows = await prisma.documentTemplate.findMany({ orderBy: { name: "asc" } })
  res.json({ data: rows.map(toTemplateDto) })
})

/** New template (admin). */
templatesRouter.post("/", authorize("admin"), async (req, res) => {
  const user = currentUser(req)
  const input = templateSchema.parse(req.body)
  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.documentTemplate.create({ data: input })
    await recordAudit(tx, { userId: user.id, action: "Template created", category: "E-Sign", recordType: "Template", recordId: row.id, after: { name: row.name } })
    return row
  })
  res.status(201).json({ data: toTemplateDto(created) })
})

/** Edit a template's name or text (admin). Documents already generated keep their own text. */
templatesRouter.patch("/:id", authorize("admin"), async (req, res) => {
  const user = currentUser(req)
  const input = templateSchema.parse(req.body)
  const updated = await prisma.$transaction(async (tx) => {
    const id = String(req.params.id)
    const existing = await tx.documentTemplate.findFirst({ where: /^[0-9a-f-]{36}$/i.test(id) ? { id } : { name: id } })
    if (!existing) throw notFound("Template")
    const row = await tx.documentTemplate.update({ where: { id: existing.id }, data: input })
    await recordAudit(tx, {
      userId: user.id,
      action: "Template edited",
      category: "E-Sign",
      recordType: "Template",
      recordId: row.id,
      before: { name: existing.name, body: existing.body },
      after: { name: row.name, body: row.body },
    })
    return row
  })
  res.json({ data: toTemplateDto(updated) })
})

// ─── Public signing link (/sign/:token), no login ────────────

export const publicSignRouter = Router()

async function findByToken(token: string, db: Db = prisma) {
  const doc = await db.document.findUnique({ where: { signTokenHash: sha256(token) }, include })
  if (!doc || !doc.signTokenExpires || doc.signTokenExpires < new Date()) throw notFound("Signing link")
  return doc
}

const publicView = (d: DocumentWithJob) => ({ code: d.code, name: d.name, client: d.job.client.name, content: d.content, status: d.status })

publicSignRouter.get("/:token", async (req, res) => {
  const doc = await prisma.$transaction(async (tx) => {
    const found = await findByToken(String(req.params.token), tx)
    return found.status === "Sent" ? setStatus(tx, { id: null, name: found.job.client.name }, found, "Viewed") : found
  })
  res.json({ data: publicView(doc) })
})

publicSignRouter.post("/:token", async (req, res) => {
  const input = signSchema.parse(req.body)
  const doc = await prisma.$transaction(async (tx) => {
    const found = await findByToken(String(req.params.token), tx)
    if (DOCUMENT_STATUSES.indexOf(found.status as DocumentStatus) >= 3) throw badRequest("This document is already signed")
    return setStatus(tx, { id: null, name: input.signerName }, found, "Signed & Completed", {
      signerName: input.signerName,
      signatureImage: input.signatureImage ?? null,
      signerIp: req.ip ?? null,
      signTokenHash: null,
    })
  })
  res.json({ data: publicView(doc) })
})
