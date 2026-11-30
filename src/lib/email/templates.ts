/**
 * src/lib/email/templates.ts
 *
 * Responsive, brand-consistent email templates for CampusFixIt.
 * Designed using the Forest Green & Warm Neutral brand palette.
 * - Primary Brand: #26734D
 * - Primary Background: #F7F8F4
 * - Main Surface: #FFFFFF
 * - Text: #202923 / #68746B
 * - Accent: #A3B18A
 */

export type NotificationEventType =
  | 'REPORT_SUBMITTED'
  | 'REPORT_VERIFIED'
  | 'REPORT_REJECTED'
  | 'STAFF_ASSIGNED'
  | 'STAFF_REASSIGNED'
  | 'WORK_STARTED'
  | 'PROGRESS_UPDATED'
  | 'REPORT_RESOLVED'
  | 'REPORT_CLOSED'
  | 'REPORT_REOPENED'

export interface EmailTemplateData {
  ticketNo: string
  title: string
  status: string
  recipientName: string
  actorName?: string
  note?: string
  priority?: string
  location?: string
  reportUrl: string
  timestamp: string
}

const STATUS_BADGES: Record<string, { bg: string; text: string; label: string }> = {
  SUBMITTED: { bg: '#EEF1E9', text: '#202923', label: 'Submitted' },
  VERIFIED: { bg: '#E1E7DE', text: '#26734D', label: 'Verified' },
  ASSIGNED: { bg: '#E8F5E9', text: '#1D5C3D', label: 'Assigned' },
  IN_PROGRESS: { bg: '#FFF8E1', text: '#C18A32', label: 'In Progress' },
  RESOLVED: { bg: '#E8F5E9', text: '#26845A', label: 'Resolved' },
  CLOSED: { bg: '#EEF1E9', text: '#68746B', label: 'Closed' },
  REJECTED: { bg: '#FFEBEE', text: '#CC514D', label: 'Rejected' },
}

export function renderEmail(
  event: NotificationEventType,
  data: EmailTemplateData
): { subject: string; html: string; text: string } {
  const { ticketNo, title, status, recipientName, actorName, note, priority, location, reportUrl, timestamp } = data

  let subject = `[CampusFixIt] [${ticketNo}] Update: ${title}`
  let eventHeadline = 'Report Status Update'
  let eventSummary = `The status of report ${ticketNo} has been updated to ${status}.`

  switch (event) {
    case 'REPORT_SUBMITTED':
      subject = `[CampusFixIt] Report Confirmation — ${ticketNo}`
      eventHeadline = 'Damage Report Submitted'
      eventSummary = 'Your campus property damage report has been received and queued for administrative review.'
      break
    case 'REPORT_VERIFIED':
      subject = `[CampusFixIt] Report Verified — ${ticketNo}`
      eventHeadline = 'Report Verified'
      eventSummary = 'Your report has been verified by the department administrator and prioritized for maintenance assignment.'
      break
    case 'REPORT_REJECTED':
      subject = `[CampusFixIt] Notice Regarding Report ${ticketNo}`
      eventHeadline = 'Report Rejected'
      eventSummary = 'Your report could not be processed for the reason specified below.'
      break
    case 'STAFF_ASSIGNED':
      subject = `[CampusFixIt] Work Order Assigned — ${ticketNo}`
      eventHeadline = 'Maintenance Staff Assigned'
      eventSummary = 'A maintenance technician has been assigned to address this issue.'
      break
    case 'STAFF_REASSIGNED':
      subject = `[CampusFixIt] Work Order Reassigned — ${ticketNo}`
      eventHeadline = 'Work Order Reassigned'
      eventSummary = 'The work order has been reassigned to a new maintenance technician.'
      break
    case 'WORK_STARTED':
      subject = `[CampusFixIt] Work In Progress — ${ticketNo}`
      eventHeadline = 'Repair Underway'
      eventSummary = 'The assigned maintenance technician has begun active repair work on this property.'
      break
    case 'PROGRESS_UPDATED':
      subject = `[CampusFixIt] Progress Note Added — ${ticketNo}`
      eventHeadline = 'Progress Update'
      eventSummary = 'A new progress note or status comment has been recorded for this report.'
      break
    case 'REPORT_RESOLVED':
      subject = `[CampusFixIt] Issue Resolved — ${ticketNo}`
      eventHeadline = 'Work Completed & Resolved'
      eventSummary = 'Repairs have been completed and verified with photographic documentation.'
      break
    case 'REPORT_CLOSED':
      subject = `[CampusFixIt] Ticket Closed — ${ticketNo}`
      eventHeadline = 'Report Closed'
      eventSummary = 'This report has been finalized and closed.'
      break
    case 'REPORT_REOPENED':
      subject = `[CampusFixIt] Report Reopened — ${ticketNo}`
      eventHeadline = 'Report Reopened'
      eventSummary = 'This report has been reopened for additional maintenance review or follow-up.'
      break
  }

  const badge = STATUS_BADGES[status] ?? { bg: '#EEF1E9', text: '#202923', label: status }

  const escapeHtml = (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

  const sanitizeHttpUrl = (rawUrl: string): string => {
    try {
      const parsed = new URL(rawUrl)
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return escapeHtml(parsed.toString())
      }
    } catch {
      // Fallback to safe relative root if URL is malformed
    }
    return '#'
  }

  const safeSubject = escapeHtml(subject)
  const safeTicketNo = escapeHtml(ticketNo)
  const safeRecipientName = escapeHtml(recipientName)
  const safeHeadline = escapeHtml(eventHeadline)
  const safeSummary = escapeHtml(eventSummary)
  const safeTitle = escapeHtml(title)
  const safeBadgeLabel = escapeHtml(badge.label)
  const safePriority = priority ? escapeHtml(priority) : ''
  const safeLocation = location ? escapeHtml(location) : ''
  const safeActorName = actorName ? escapeHtml(actorName) : ''
  const safeTimestamp = escapeHtml(timestamp)
  const safeNote = note ? escapeHtml(note) : ''
  const safeReportUrl = sanitizeHttpUrl(reportUrl)

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeSubject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F7F8F4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #202923;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #F7F8F4; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #FFFFFF; border-radius: 12px; border: 1px solid #E1E7DE; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          
          <!-- Brand Header -->
          <tr>
            <td style="background-color: #26734D; padding: 24px; text-align: left;">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <span style="font-size: 20px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.3px;">CampusFixIt</span>
                    <span style="display: block; font-size: 11px; font-weight: 500; color: #EEF1E9; text-transform: uppercase; letter-spacing: 1px; margin-top: 2px;">Campus Maintenance & Property Operations</span>
                  </td>
                  <td align="right">
                    <span style="background-color: rgba(255, 255, 255, 0.2); color: #FFFFFF; font-size: 11px; font-family: monospace; font-weight: 600; padding: 4px 8px; border-radius: 6px;">${safeTicketNo}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 28px 24px;">
              <p style="margin: 0 0 16px 0; font-size: 14px; color: #68746B;">Hello <strong>${safeRecipientName}</strong>,</p>
              
              <h1 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #202923; line-height: 1.3;">${safeHeadline}</h1>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #202923;">${safeSummary}</p>

              <!-- Ticket Info Box -->
              <table role="presentation" width="100%" style="background-color: #F7F8F4; border-radius: 8px; border: 1px solid #E1E7DE; padding: 16px; margin-bottom: 24px;">
                <tr>
                  <td style="padding-bottom: 8px; font-size: 12px; color: #68746B; width: 100px;">Issue:</td>
                  <td style="padding-bottom: 8px; font-size: 13px; font-weight: 600; color: #202923;">${safeTitle}</td>
                </tr>
                <tr>
                  <td style="padding-bottom: 8px; font-size: 12px; color: #68746B;">Current Status:</td>
                  <td style="padding-bottom: 8px;">
                    <span style="background-color: ${badge.bg}; color: ${badge.text}; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 4px; display: inline-block;">
                      ${safeBadgeLabel}
                    </span>
                  </td>
                </tr>
                ${safePriority ? `
                <tr>
                  <td style="padding-bottom: 8px; font-size: 12px; color: #68746B;">Priority:</td>
                  <td style="padding-bottom: 8px; font-size: 13px; font-weight: 600; color: #202923;">${safePriority}</td>
                </tr>
                ` : ''}
                ${safeLocation ? `
                <tr>
                  <td style="padding-bottom: 8px; font-size: 12px; color: #68746B;">Location:</td>
                  <td style="padding-bottom: 8px; font-size: 13px; color: #202923;">${safeLocation}</td>
                </tr>
                ` : ''}
                ${safeActorName ? `
                <tr>
                  <td style="padding-bottom: 8px; font-size: 12px; color: #68746B;">Updated By:</td>
                  <td style="padding-bottom: 8px; font-size: 13px; color: #202923;">${safeActorName}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="font-size: 12px; color: #68746B;">Timestamp:</td>
                  <td style="font-size: 12px; color: #68746B;">${safeTimestamp}</td>
                </tr>
              </table>

              <!-- Note / Feedback Quote -->
              ${safeNote ? `
              <div style="background-color: #EEF1E9; border-left: 4px solid #26734D; padding: 12px 16px; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
                <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #26734D; display: block; margin-bottom: 4px;">Update Notes / Remarks</span>
                <p style="margin: 0; font-size: 13px; color: #202923; line-height: 1.5; font-style: italic;">"${safeNote}"</p>
              </div>
              ` : ''}

              <!-- Action Button -->
              <div style="text-align: center; margin: 32px 0 16px 0;">
                <a href="${safeReportUrl}" style="background-color: #26734D; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px; display: inline-block;">
                  View Report in CampusFixIt &rarr;
                </a>
              </div>
              
              <p style="font-size: 12px; color: #68746B; text-align: center; margin: 0;">
                Or copy and paste this secure link into your browser:<br>
                <a href="${safeReportUrl}" style="color: #26734D; text-decoration: underline; word-break: break-all;">${safeReportUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #EEF1E9; padding: 20px 24px; border-top: 1px solid #E1E7DE; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 11px; color: #68746B;">
                This is an automated institutional notification from CampusFixIt. Please do not reply directly to this email.
              </p>
              <p style="margin: 0; font-size: 11px; color: #A3B18A;">
                Campus Estates & Maintenance Operations &bull; College Campus Facilities
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`

  const text = `
CampusFixIt — Campus Property Damage Reporting
--------------------------------------------------
Ticket ID: ${ticketNo}
Status: ${status}
Issue: ${title}

Hello ${recipientName},

${eventHeadline}:
${eventSummary}

${priority ? `Priority: ${priority}\n` : ''}${location ? `Location: ${location}\n` : ''}${actorName ? `Updated By: ${actorName}\n` : ''}Timestamp: ${timestamp}

${note ? `Notes: "${note}"\n` : ''}
View this report securely:
${reportUrl}

--------------------------------------------------
This is an automated institutional notification from CampusFixIt.
`.trim()

  return { subject, html, text }
}
