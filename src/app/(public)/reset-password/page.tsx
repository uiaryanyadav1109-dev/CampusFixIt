"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Eye, EyeOff, Loader2, ShieldAlert, CheckCircle2, KeyRound } from "lucide-react"
import { AuthLayoutShell } from "@/components/AuthLayoutShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"

function ResetPasswordInner() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") || ""

  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    if (!token) {
      setErrorMsg("Reset token is missing from the link. Please request a new password reset.")
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.")
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        const firstDetail = data?.error?.details?.[0]?.message
        setErrorMsg(firstDetail || data?.error?.message || "Invalid or expired reset token.")
        return
      }
      setSuccessMsg(data.message || "Password reset successfully.")
    } catch {
      setErrorMsg("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayoutShell
      title="Set a new password"
      subtitle="Choose a strong new password for your CampusFixIt account."
    >
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-6">
          {!token ? (
            <div className="space-y-4 text-center py-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">Invalid Reset Link</h2>
              <p className="text-xs text-muted-foreground">
                This password reset link is missing a valid token or has expired.
              </p>
              <Button asChild className="w-full h-11">
                <Link href="/forgot-password">Request New Reset Link</Link>
              </Button>
            </div>
          ) : successMsg ? (
            <div className="space-y-4 text-center py-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">Password Updated</h2>
              <p className="text-xs text-muted-foreground">{successMsg}</p>
              <Button asChild className="w-full h-11 font-semibold">
                <Link href="/login">Sign In with New Password</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="reset-pw" className="text-xs font-semibold text-foreground block">
                  New Password
                </label>
                <div className="relative">
                  <Input
                    id="reset-pw"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters, upper, lower, number"
                    required
                    disabled={submitting}
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reset-confirm" className="text-xs font-semibold text-foreground block">
                  Confirm New Password
                </label>
                <Input
                  id="reset-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  disabled={submitting}
                  className="h-11"
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full h-11 gap-2 font-semibold">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Resetting password...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    <span>Reset Password</span>
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthLayoutShell>
  )
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <ResetPasswordInner />
    </React.Suspense>
  )
}
