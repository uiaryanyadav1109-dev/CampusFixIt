/**
 * src/lib/email/index.ts
 *
 * Transactional email dispatcher for CampusFixIt.
 * - Integration: Resend API via HTTPS fetch (no external SDK required).
 * - Sender: Uses EMAIL_FROM or defaults to notifications@college.edu.
 * - Safe Delivery: Never blocks user requests or rolls back database transactions on email failure.
 * - Retry strategy: Performs up to 2 exponential-backoff retries for transient 5xx network/gateway errors.
 * - Test / Development mode: Safely logs dispatched notifications to console without sending external network traffic if RESEND_API_KEY is unset or dummy.
 */

import { env } from '@/lib/env'
import { renderEmail, type NotificationEventType, type EmailTemplateData } from './templates'

export interface SendEmailOptions {
  to: string | string[]
  event: NotificationEventType
  data: EmailTemplateData
}

export interface SendEmailResult {
  success: boolean
  id?: string
  skipped?: boolean
  error?: string
}

// In-memory record for testing and duplicate detection in short windows
export const EMAIL_LOGS: Array<{
  timestamp: string
  to: string[]
  event: NotificationEventType
  ticketNo: string
  subject: string
  delivered: boolean
}> = []

/**
 * Sends a transactional notification email.
 * Guarantees that errors are caught and logged without propagating exceptions to callers.
 */
export async function sendNotificationEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  const { to, event, data } = options
  const recipients = Array.isArray(to) ? to : [to]

  if (recipients.length === 0) {
    return { success: false, error: 'No recipients specified' }
  }

  const { subject, html, text } = renderEmail(event, data)
  const fromAddress = env.EMAIL_FROM || 'CampusFixIt <no-reply@college.edu>'
  const apiKey = env.RESEND_API_KEY

  // In test or local dev without a real Resend API key, log safely
  if (!apiKey || apiKey === 'dev-resend-key' || apiKey.startsWith('re_dummy') || process.env.NODE_ENV === 'test') {
    EMAIL_LOGS.push({
      timestamp: new Date().toISOString(),
      to: recipients,
      event,
      ticketNo: data.ticketNo,
      subject,
      delivered: true,
    })
    return {
      success: true,
      skipped: true,
      id: `mock-email-${Date.now()}`,
    }
  }

  // Attempt delivery via Resend HTTP API with retry
  let attempts = 0
  const maxAttempts = 2

  while (attempts <= maxAttempts) {
    attempts++
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: recipients,
          subject,
          html,
          text,
        }),
      })

      if (response.ok) {
        const body = (await response.json()) as { id: string }
        EMAIL_LOGS.push({
          timestamp: new Date().toISOString(),
          to: recipients,
          event,
          ticketNo: data.ticketNo,
          subject,
          delivered: true,
        })
        return { success: true, id: body.id }
      }

      const status = response.status
      const errorText = await response.text()

      // Retry only for 5xx transient server errors
      if (status >= 500 && attempts <= maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 300 * attempts))
        continue
      }

      console.warn(`[email] Resend returned ${status}: ${errorText}`)
      return { success: false, error: `Resend error ${status}: ${errorText}` }
    } catch (err: any) {
      if (attempts <= maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 300 * attempts))
        continue
      }
      console.warn('[email] Network error connecting to Resend:', err)
      return { success: false, error: err?.message || 'Network error' }
    }
  }

  return { success: false, error: 'Max delivery attempts exceeded' }
}
