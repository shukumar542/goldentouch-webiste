import nodemailer from "nodemailer"
import { env } from "../config/env.js"
import { logger } from "./logger.js"

export type MailAttachment = { filename: string; content: Buffer; contentType?: string }
export type Mail = { to: string; subject: string; text: string; attachments?: MailAttachment[] }

/**
 * Sends email through SMTP when SMTP_HOST / SMTP_USER / SMTP_PASS are set
 * (Gmail for testing now, the client's mail server later: only .env changes).
 * Without them, messages are written to the server log instead.
 */
const transport = env.mailEnabled
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465, // 465 = TLS from the start, 587 = STARTTLS
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null

const from = env.MAIL_FROM || env.SMTP_USER

/**
 * Sends one email. A delivery problem is logged and does not fail the request
 * that triggered it (the reset link, signing link or estimate is still saved).
 * Returns true when the mail server accepted the message.
 */
export async function sendMail(mail: Mail) {
  if (!transport) {
    logger.warn({ to: mail.to, subject: mail.subject }, "Email not sent (SMTP not configured)")
    logger.info(`\n--- email to ${mail.to} ---\n${mail.subject}\n\n${mail.text}\n---`)
    return false
  }
  try {
    const info = await transport.sendMail({
      from,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      attachments: mail.attachments,
    })
    logger.info({ to: mail.to, subject: mail.subject, messageId: info.messageId }, "Email sent")
    return true
  } catch (error) {
    logger.error({ err: error, to: mail.to, subject: mail.subject }, "Email could not be sent")
    return false
  }
}

/** Checks the SMTP login once at startup so a wrong password shows up early. */
export async function verifyMailer() {
  if (!transport) {
    logger.info("Email: SMTP not configured, messages are logged instead of sent")
    return
  }
  try {
    await transport.verify()
    logger.info({ host: env.SMTP_HOST, user: env.SMTP_USER }, "Email: SMTP login OK")
  } catch (error) {
    logger.error({ err: error, host: env.SMTP_HOST }, "Email: SMTP login failed, check SMTP_* in .env")
  }
}
