import { Router } from "express"
import { z } from "zod"
import { currentUser } from "../../middleware/authenticate.js"
import { authorize, STAFF } from "../../middleware/authorize.js"
import * as users from "./users.service.js"
import { createUserSchema, directoryQuery, listUsersQuery, updateUserSchema } from "./users.schemas.js"

export const usersRouter = Router()
const idParam = z.object({ id: z.string().uuid() })

// Staff picker for job assignment — admin and office staff.
usersRouter.get("/directory", authorize(...STAFF), async (req, res) => {
  res.json({ data: await users.directory(directoryQuery.parse(req.query).role) })
})

// User management — admin only.
usersRouter.use(authorize("admin"))

usersRouter.get("/", async (req, res) => {
  res.json(await users.listUsers(listUsersQuery.parse(req.query)))
})

usersRouter.post("/", async (req, res) => {
  res.status(201).json({ data: await users.createUser(currentUser(req).id, createUserSchema.parse(req.body)) })
})

usersRouter.get("/:id", async (req, res) => {
  res.json({ data: await users.getUser(idParam.parse(req.params).id) })
})

usersRouter.patch("/:id", async (req, res) => {
  const { id } = idParam.parse(req.params)
  res.json({ data: await users.updateUser(currentUser(req).id, id, updateUserSchema.parse(req.body)) })
})
