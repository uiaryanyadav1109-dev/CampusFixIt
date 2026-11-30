"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2, ShieldAlert, Loader2, Mail } from "lucide-react"
import { AuthLayoutShell } from "@/components/AuthLayoutShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"

function VerifyEmailInner() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") || ""

  const [status, setStatus] = React.useState<"idle" | "verifying" | "success" | "error">(() =>
    token ? "verifying" : "idle"
  )
  const [message, setMessage] = React.useState<string>("")

  const [resendEmail, setResendEmail] = React.useState("")
  const [resending, setResending] = React.useState(false)
  const [resendMessage, setResendMessage] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!token) return
    let active = true
    fetch("/api/v1/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json()
        if (!active) return
        if (res.ok) {
          setStatus("success")
          setMessage(data.message || "Email verified successfully.")
        } else {
          setStatus("error")
          setMessage(data?.error?.message || "Invalid or expired verification link.")
        }
      })
      .catch(() => {
        if (active) {
          setStatus("error")
          setMessage("Network error while verifying your email.")
        }
      })
    return () => {
      active = false
    }
  }, [token])

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (resending) return
    setResending(true)
    setResendMessage(null)

    try {
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail.trim() }),
      })
      const data = await res.json()
      setResendMessage(data.message || data?.error?.message || "Request processed.")
    } catch {
      setResendMessage("Unable to resend verification email right now.")
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayoutShell
      title="Email Verification"
      subtitle="Verify your institutional email address to activate your CampusFixIt account."
    >
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-6 space-y-5">
          {status === "verifying" && (
            <div className="py-6 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              <p className="text-xs text-muted-foreground">Verifying your email address...</p>
            </div>
          )}

          {status === "success" && (
            <div className="py-4 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">Email Verified</h2>
              <p className="text-xs text-muted-foreground">{message}</p>
              <Button asChild className="w-full h-11 font-semibold">
                <Link href="/login">Sign In Now</Link>
              </Button>
            </div>
          )}

          {status === "error" && (
            <div className="py-3 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">Verification Failed</h2>
              <p className="text-xs text-rose-600 dark:text-rose-400">{message}</p>
            </div>
          )}

          {(status === "idle" || status === "error") && (
            <form onSubmit={handleResend} className="space-y-4 border-t border-border pt-4">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-foreground">Resend verification link</h3>
                <p className="text-[11px] text-muted-foreground">
                  Enter your institutional email address to receive a new verification link.
                </p>
              </div>
              <Input
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="name@college.edu"
                required
                disabled={resending}
                className="h-11"
                aria-label="Email for verification link"
              />
              {resendMessage && <p className="text-xs text-muted-foreground">{resendMessage}</p>}
              <Button type="submit" variant="outline" disabled={resending} className="w-full h-11 gap-2 text-xs font-semibold">
                <Mail className="h-4 w-4" />
                <span>{resending ? "Sending..." : "Resend Verification Email"}</span>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Return to Sign In
        </Link>
      </p>
    </AuthLayoutShell>
  )
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <VerifyEmailInner />
    </React.Suspense>
  )
}
