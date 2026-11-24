import { describe, it, expect, beforeEach } from 'vitest'
import { renderEmail, type NotificationEventType } from '@/lib/email/templates'
import { sendNotificationEmail, EMAIL_LOGS } from '@/lib/email'

describe('Email Templates & Branding', () => {
  const sampleData = {
    ticketNo: 'CPD-2026-00042',
    title: 'Broken Staircase Handrail',
    status: 'VERIFIED',
    recipientName: 'Aryan Yadav',
    actorName: 'Priya Sharma (Estates Admin)',
    note: 'Inspection confirmed hazardous wobble.',
    priority: 'HIGH',
    location: 'Engineering Block Floor 2',
    reportUrl: 'http://localhost:3000/reports/uuid-123',
    timestamp: 'Nov 24, 2026, 6:00 PM UTC',
  }

  const allEvents: NotificationEventType[] = [
    'REPORT_SUBMITTED',
    'REPORT_VERIFIED',
    'REPORT_REJECTED',
    'STAFF_ASSIGNED',
    'STAFF_REASSIGNED',
    'WORK_STARTED',
    'PROGRESS_UPDATED',
    'REPORT_RESOLVED',
    'REPORT_CLOSED',
    'REPORT_REOPENED',
  ]

  it.each(allEvents)('renders responsive HTML and text versions for event: %s', (event) => {
    const { subject, html, text } = renderEmail(event, sampleData)

    expect(subject).toContain('CampusFixIt')
    expect(subject).toContain(sampleData.ticketNo)
    expect(html).toContain('CampusFixIt')
    expect(html).toContain(sampleData.ticketNo)
    expect(html).toContain(sampleData.recipientName)
    expect(html).toContain(sampleData.reportUrl)
    expect(text).toContain(sampleData.ticketNo)
    expect(text).toContain(sampleData.reportUrl)
  })

  it('includes note quote when present and omits when absent', () => {
    const withNote = renderEmail('REPORT_REJECTED', sampleData)
    expect(withNote.html).toContain('Inspection confirmed hazardous wobble.')

    const withoutNote = renderEmail('REPORT_SUBMITTED', { ...sampleData, note: undefined })
    expect(withoutNote.html).not.toContain('Update Notes / Remarks')
  })
})

describe('Email Dispatcher & Resilience', () => {
  beforeEach(() => {
    EMAIL_LOGS.length = 0
  })

  it('safely logs emails in test/mock environment without failing', async () => {
    const result = await sendNotificationEmail({
      to: 'student.demo@college.edu',
      event: 'REPORT_SUBMITTED',
      data: {
        ticketNo: 'CPD-2026-00042',
        title: 'Broken Bench',
        status: 'SUBMITTED',
        recipientName: 'Aryan Yadav',
        reportUrl: 'http://localhost:3000/reports/uuid-1',
        timestamp: 'Nov 24, 2026 UTC',
      },
    })

    expect(result.success).toBe(true)
    expect(EMAIL_LOGS.length).toBe(1)
    expect(EMAIL_LOGS[0].ticketNo).toBe('CPD-2026-00042')
    expect(EMAIL_LOGS[0].to).toContain('student.demo@college.edu')
  })

  it('handles empty recipients gracefully without throwing', async () => {
    const result = await sendNotificationEmail({
      to: [],
      event: 'REPORT_RESOLVED',
      data: {
        ticketNo: 'CPD-2026-00042',
        title: 'Broken Bench',
        status: 'RESOLVED',
        recipientName: 'Aryan Yadav',
        reportUrl: 'http://localhost:3000/reports/uuid-1',
        timestamp: 'Nov 24, 2026 UTC',
      },
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('No recipients')
  })
})
