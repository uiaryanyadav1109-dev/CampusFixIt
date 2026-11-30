import { env } from "@/lib/env"
import { isEmailDeliveryConfigured } from "@/lib/auth"

export interface AuthEmailResult {
  sent: boolean
  configured: boolean
  error?: string
}

async function dispatchResendEmail(
  to: string,
  subject: string,
  html: string,
  text: string
): Promise<AuthEmailResult> {
  if (!isEmailDeliveryConfigured() || process.env.NODE_ENV === "test") {
    return { sent: false, configured: isEmailDeliveryConfigured() }
  }

  const from = env.EMAIL_FROM || "CampusFixIt <no-reply@college.edu>"
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    })

    if (!res.ok) {
      const errText = await res.text()
      console.warn(`[auth-email] Resend returned ${res.status}: ${errText}`)
      return { sent: false, configured: true, error: `Email gateway error (${res.status})` }
    }

    return { sent: true, configured: true }
  } catch (err) {
    console.warn("[auth-email] Network error sending email:", err)
    return { sent: false, configured: true, error: "Network error sending email" }
  }
}

export async function sendAuthVerificationEmail(
  to: string,
  name: string,
  rawToken: string
): Promise<AuthEmailResult> {
  const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`
  const subject = "Verify your CampusFixIt account"
  const text = `Hello ${name},\n\nVerify your CampusFixIt email address by opening this link (valid for 24 hours):\n${verifyUrl}\n\nIf you did not create this account, you can ignore this message.`
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
      <h2 style="color:#1D5C3D;margin-bottom:12px;">Verify your CampusFixIt email</h2>
      <p style="font-size:14px;line-height:1.6;">Hello ${name},</p>
      <p style="font-size:14px;line-height:1.6;">Please verify your institutional email address to activate your CampusFixIt account. This link expires in <strong>24 hours</strong>.</p>
      <p style="margin:24px 0;">
        <a href="${verifyUrl}" style="background:#1D5C3D;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;">Verify Email Address</a>
      </p>
      <p style="font-size:12px;color:#6B7280;">If you did not register for CampusFixIt, you can safely ignore this email.</p>
    </div>
  `
  return dispatchResendEmail(to, subject, html, text)
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  rawToken: string
): Promise<AuthEmailResult> {
  const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`
  const subject = "Reset your CampusFixIt password"
  const text = `Hello ${name},\n\nA password reset was requested for your CampusFixIt account. Open this link within 1 hour to set a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this message.`
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
      <h2 style="color:#1D5C3D;margin-bottom:12px;">Password Reset Request</h2>
      <p style="font-size:14px;line-height:1.6;">Hello ${name},</p>
      <p style="font-size:14px;line-height:1.6;">We received a request to reset your CampusFixIt password. This single-use link expires in <strong>1 hour</strong>.</p>
      <p style="margin:24px 0;">
        <a href="${resetUrl}" style="background:#1D5C3D;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;">Reset Password</a>
      </p>
      <p style="font-size:12px;color:#6B7280;">If you did not request a password reset, no changes have been made to your account.</p>
    </div>
  `
  return dispatchResendEmail(to, subject, html, text)
}

export async function sendPasswordChangedEmail(to: string, name: string): Promise<AuthEmailResult> {
  const subject = "Your CampusFixIt password was changed"
  const text = `Hello ${name},\n\nYour CampusFixIt account password was successfully updated. If you did not perform this change, contact Campus IT or Facilities Support immediately.`
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
      <h2 style="color:#1D5C3D;margin-bottom:12px;">Security Notice: Password Changed</h2>
      <p style="font-size:14px;line-height:1.6;">Hello ${name},</p>
      <p style="font-size:14px;line-height:1.6;">Your CampusFixIt password was just changed. If this was not you, please contact Campus IT or Facilities Support immediately.</p>
    </div>
  `
  return dispatchResendEmail(to, subject, html, text)
}
