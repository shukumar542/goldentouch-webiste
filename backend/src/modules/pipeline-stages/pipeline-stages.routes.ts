import { Router } from "express"
import { z } from "zod"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize } from "../../middleware/authorize.js"
import { prisma } from "../../lib/prisma.js"
import { badRequest, conflict, notFound } from "../../utils/AppError.js"
import { recordAudit } from "../audit/audit.service.js"
import type { PipelineStage } from "../../generated/prisma/client.js"

export const pipelineStagesRouter = Router()

const idParam = z.object({ id: z.string().uuid() })
const toDto = (stage: PipelineStage & { _count?: { jobs: number } }) => ({
  id: stage.id,
  name: stage.name,
  position: stage.position,
  isFinal: stage.isFinal,
  ...(stage._count && { jobCount: stage._count.jobs }),
})
const audit = (actorId: string, action: string, recordId: string, after?: Record<string, string | number | boolean | string[]>) =>
  recordAudit(prisma, { userId: actorId, action, category: "Settings", recordType: "PipelineStage", recordId, after })

// Every signed-in role sees stage names (they appear on jobs).
pipelineStagesRouter.get("/", async (_req, res) => {
  const stages = await prisma.pipelineStage.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { jobs: true } } } })
  res.json({ data: stages.map(toDto) })
})

// Changes — admin only (Settings → Pipeline).
pipelineStagesRouter.use(authorize("admin"))

pipelineStagesRouter.post("/", async (req, res) => {
  const input = z.object({ name: z.string().trim().min(1).max(80), isFinal: z.boolean().default(false) }).parse(req.body)
  const last = await prisma.pipelineStage.findFirst({ orderBy: { position: "desc" } })
  const stage = await prisma.$transaction(async (tx) => {
    if (input.isFinal) await tx.pipelineStage.updateMany({ data: { isFinal: false } })
    return tx.pipelineStage.create({ data: { ...input, position: (last?.position ?? 0) + 1 } })
  })
  await audit(currentUser(req).id, "Pipeline stage created", stage.id, { name: stage.name })
  res.status(201).json({ data: toDto(stage) })
})

/**
 * Replace the stage list by names, in order (the settings screen edits names).
 * One changed name at the same position is a rename; otherwise names are matched,
 * new ones created and missing ones deleted (their jobs move to the first stage).
 */
pipelineStagesRouter.put("/", async (req, res) => {
  const { names } = z.object({ names: z.array(z.string().trim().min(1).max(80)).min(1).max(30) }).parse(req.body)
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw badRequest("Stage names must be unique")
  const current = await prisma.pipelineStage.findMany({ orderBy: { position: "asc" } })

  await prisma.$transaction(async (tx) => {
    const differing = current.map((stage, i) => (stage.name !== names[i] ? i : -1)).filter((i) => i >= 0)
    if (names.length === current.length && differing.length === 1) {
      const index = differing[0]!
      await tx.pipelineStage.update({ where: { id: current[index]!.id }, data: { name: names[index]! } })
      return
    }
    // Free the names first so the unique index never clashes while reordering.
    const kept = current.filter((stage) => names.includes(stage.name))
    const removed = current.filter((stage) => !names.includes(stage.name))
    const created = []
    for (const name of names.filter((n) => !current.some((s) => s.name === n))) {
      created.push(await tx.pipelineStage.create({ data: { name, position: 1000 + created.length } }))
    }
    const all = [...kept, ...created]
    for (const [position, name] of names.entries()) {
      await tx.pipelineStage.update({ where: { id: all.find((s) => s.name === name)!.id }, data: { position: position + 1 } })
    }
    if (removed.length) {
      const first = all.find((s) => s.name === names[0])!
      await tx.job.updateMany({ where: { stageId: { in: removed.map((s) => s.id) } }, data: { stageId: first.id, stageChangedAt: new Date() } })
      await tx.pipelineStage.deleteMany({ where: { id: { in: removed.map((s) => s.id) } } })
    }
    if (!(await tx.pipelineStage.findFirst({ where: { isFinal: true } }))) {
      await tx.pipelineStage.update({ where: { id: all.find((s) => s.name === names.at(-1))!.id }, data: { isFinal: true } })
    }
  })
  await audit(currentUser(req).id, "Pipeline stages updated", "all", { names })
  const stages = await prisma.pipelineStage.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { jobs: true } } } })
  res.json({ data: stages.map(toDto) })
})

/** New order: every stage id exactly once. */
pipelineStagesRouter.put("/order", async (req, res) => {
  const { ids } = z.object({ ids: z.array(z.string().uuid()).min(1) }).parse(req.body)
  const all = await prisma.pipelineStage.findMany({ select: { id: true } })
  if (ids.length !== all.length || new Set(ids).size !== ids.length || !all.every((s) => ids.includes(s.id))) {
    throw badRequest("ids must list every stage exactly once")
  }
  await prisma.$transaction(ids.map((id, index) => prisma.pipelineStage.update({ where: { id }, data: { position: index + 1 } })))
  await audit(currentUser(req).id, "Pipeline stages reordered", "all", { ids })
  const stages = await prisma.pipelineStage.findMany({ orderBy: { position: "asc" } })
  res.json({ data: stages.map(toDto) })
})

pipelineStagesRouter.patch("/:id", async (req, res) => {
  const { id } = idParam.parse(req.params)
  const input = z.object({ name: z.string().trim().min(1).max(80), isFinal: z.boolean() }).partial().parse(req.body)
  if (!(await prisma.pipelineStage.findUnique({ where: { id } }))) throw notFound("Stage")
  const stage = await prisma.$transaction(async (tx) => {
    // Only one stage can be the final "Completed / Paid" stage.
    if (input.isFinal) await tx.pipelineStage.updateMany({ where: { id: { not: id } }, data: { isFinal: false } })
    return tx.pipelineStage.update({ where: { id }, data: input })
  })
  await audit(currentUser(req).id, "Pipeline stage updated", id, { name: stage.name, isFinal: stage.isFinal })
  res.json({ data: toDto(stage) })
})

/** Jobs in the stage must be moved first: pass ?moveTo=<stageId>. */
pipelineStagesRouter.delete("/:id", async (req, res) => {
  const { id } = idParam.parse(req.params)
  const { moveTo } = z.object({ moveTo: z.string().uuid().optional() }).parse(req.query)
  const stage = await prisma.pipelineStage.findUnique({ where: { id }, include: { _count: { select: { jobs: true } } } })
  if (!stage) throw notFound("Stage")
  if (stage._count.jobs > 0) {
    if (!moveTo) throw conflict(`${stage._count.jobs} job(s) are in this stage. Pass ?moveTo=<stageId> to move them first.`)
    if (moveTo === id || !(await prisma.pipelineStage.findUnique({ where: { id: moveTo } }))) throw badRequest("moveTo must be another existing stage")
  }
  await prisma.$transaction(async (tx) => {
    if (moveTo) await tx.job.updateMany({ where: { stageId: id }, data: { stageId: moveTo, stageChangedAt: new Date() } })
    await tx.pipelineStage.delete({ where: { id } })
  })
  await audit(currentUser(req).id, "Pipeline stage deleted", id, { name: stage.name, ...(moveTo && { movedJobsTo: moveTo }) })
  res.status(204).end()
})
