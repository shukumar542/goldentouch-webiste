import { Router } from "express"
import { z } from "zod"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import * as clients from "./clients.service.js"
import { clientSelfUpdateSchema, createClientSchema, listClientsQuery, updateClientSchema } from "./clients.schemas.js"

export const clientsRouter = Router()
const idParam = z.object({ id: z.string().min(1).max(64) })

clientsRouter.get("/", authorize(...STAFF), async (req, res) => {
  res.json(await clients.listClients(listClientsQuery.parse(req.query)))
})

clientsRouter.post("/", authorize(...STAFF), async (req, res) => {
  res.status(201).json({ data: await clients.createClient(currentUser(req).id, createClientSchema.parse(req.body)) })
})

clientsRouter.get("/:id", authorize(...STAFF, "client"), async (req, res) => {
  res.json({ data: await clients.getClient(currentUser(req), idParam.parse(req.params).id) })
})

clientsRouter.patch("/:id", authorize(...STAFF, "client"), async (req, res) => {
  const user = currentUser(req)
  const schema = user.role === "client" ? clientSelfUpdateSchema.strict() : updateClientSchema
  res.json({ data: await clients.updateClient(user, idParam.parse(req.params).id, schema.parse(req.body)) })
})
