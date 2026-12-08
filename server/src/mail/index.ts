import { appendFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import type { Config } from '../config.js'

export interface MailMessage { to: string; subject: string; text: string; html?: string }
export interface Mailer { readonly name: string; send(msg: MailMessage): Promise<void> }

/** Last messages sent by the console mailer (in-process; used by tests). */
export const devOutbox: (MailMessage & { at: Date })[] = []

/** Used when SMTP is not configured: logs the message (incl. links) instead of sending it. */
export class ConsoleMailer implements Mailer {
  readonly name = 'console'
  constructor(private log: (msg: string) => void, private file?: string) {}
  async send(msg: MailMessage) {
    devOutbox.push({ ...msg, at: new Date() })
    if (devOutbox.length > 50) devOutbox.shift()
    this.log(`[mail:console] to=${msg.to} subject="${msg.subject}"\n${msg.text}`)
    if (this.file) {
      await mkdir(path.dirname(this.file), { recursive: true })
      await appendFile(this.file, JSON.stringify({ at: new Date().toISOString(), ...msg }) + '\n')
    }
  }
}

/** Any SMTP server (free: Gmail with an app password, Brevo, Mailtrap sandbox, ...). */
export class SmtpMailer implements Mailer {
  readonly name = 'smtp'
  private transport: Promise<import('nodemailer').Transporter>
  constructor(private config: Config) {
    this.transport = import('nodemailer').then((m) => m.default.createTransport({
      host: config.smtpHost, port: config.smtpPort, secure: config.smtpPort === 465,
      auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPass } : undefined,
    }))
  }
  async send(msg: MailMessage) {
    await (await this.transport).sendMail({ from: this.config.mailFrom, ...msg })
  }
}

export function createMailer(config: Config, log: (msg: string) => void): Mailer {
  return config.smtpHost ? new SmtpMailer(config) : new ConsoleMailer(log, config.devMailFile)
}
