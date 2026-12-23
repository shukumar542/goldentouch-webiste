import { z } from "zod"

const email = z.string().trim().toLowerCase().email("Enter a valid email address")
/** Rule for new passwords. Login accepts whatever was set before. */
export const newPassword = z.string().min(8, "Password must be at least 8 characters").max(128)

export const loginSchema = z.object({ email, password: z.string().min(1, "Password is required").max(128) })
export const forgotPasswordSchema = z.object({ email })
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password: newPassword })
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword })
export const updateProfileSchema = z
  .object({ name: z.string().trim().min(1).max(120), phone: z.string().trim().max(40).nullable() })
  .partial()
