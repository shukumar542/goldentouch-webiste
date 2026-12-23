import { logger } from "./logger.js"

export type Mail = { to: string; subject: string; text: string }

/**
 * Email is not wired to a provider yet (SMTP / SendGrid / SES come later).
 * Until then messages are written to the server log so flows like
 * "forgot password" can be tested locally. Nothing is actually sent.
 */
export async function sendMail(mail: Mail) {
  logger.warn({ to: mail.to, subject: mail.subject }, "Email not sent (no provider configured)")
  logger.info(`\n--- email to ${mail.to} ---\n${mail.subject}\n\n${mail.text}\n---`)
}
