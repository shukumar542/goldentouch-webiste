import { Router } from "express"
import { authenticate, currentUser } from "../../middleware/authenticate.js"
import { authLimiter } from "../../middleware/rateLimit.js"
import * as auth from "./auth.service.js"
import { changePasswordSchema, forgotPasswordSchema, loginSchema, resetPasswordSchema, updateProfileSchema } from "./auth.schemas.js"

export const authRouter = Router()

authRouter.post("/login", authLimiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body)
  res.json({ data: await auth.login(email, password) })
})

authRouter.post("/forgot-password", authLimiter, async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body)
  await auth.requestPasswordReset(email)
  res.status(202).json({ data: { message: "If an account exists for this email, a reset link has been sent." } })
})

authRouter.post("/reset-password", authLimiter, async (req, res) => {
  const { token, password } = resetPasswordSchema.parse(req.body)
  await auth.resetPassword(token, password)
  res.json({ data: { message: "Password updated. You can sign in now." } })
})

// Signed-in routes
authRouter.get("/me", authenticate, async (req, res) => {
  res.json({ data: await auth.getProfile(currentUser(req).id) })
})

authRouter.patch("/me", authenticate, async (req, res) => {
  res.json({ data: await auth.updateProfile(currentUser(req).id, updateProfileSchema.parse(req.body)) })
})

authRouter.post("/change-password", authenticate, authLimiter, async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body)
  res.json({ data: await auth.changePassword(currentUser(req).id, currentPassword, newPassword) })
})

/** Tokens are stateless: the frontend drops its token. This just confirms the session was valid. */
authRouter.post("/logout", authenticate, (_req, res) => {
  res.status(204).end()
})

authRouter.post("/logout-all", authenticate, async (req, res) => {
  await auth.logoutEverywhere(currentUser(req).id)
  res.status(204).end()
})
