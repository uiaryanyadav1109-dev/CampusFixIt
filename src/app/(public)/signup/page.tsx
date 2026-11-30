"use client"

import * as React from "react"
import Link from "next/link"
import { Eye, EyeOff, Loader2, ShieldAlert, CheckCircle2, UserPlus } from "lucide-react"
import { AuthLayoutShell } from "@/components/AuthLayoutShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface DepartmentOption {
  id: string
  name: string
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[a-z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" }
  if (score <= 3) return { score: 2, label: "Fair", color: "bg-amber-500" }
  if (score === 4) return { score: 3, label: "Good", color: "bg-emerald-500" }
  return { score: 4, label: "Strong", color: "bg-primary" }
}

export default function SignupPage() {
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [campusId, setCampusId] = React.useState("")
  const [departmentId, setDepartmentId] = React.useState("")
  const [departments, setDepartments] = React.useState<DepartmentOption[]>([])
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [agreedToTerms, setAgreedToTerms] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)

  const [submitting, setSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    fetch("/api/v1/departments")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.items) {
          setDepartments(data.items)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const strength = getPasswordStrength(password)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.")
      return
    }
    if (!agreedToTerms) {
      setErrorMsg("You must accept the Terms of Use and Privacy Policy to create an account.")
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          campusId: campusId.trim() || undefined,
          departmentId: departmentId || null,
          password,
          confirmPassword,
          agreedToTerms,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        const firstDetail = data?.error?.details?.[0]?.message
        setErrorMsg(firstDetail || data?.error?.message || "Unable to create account.")
        return
      }

      setSuccessMsg(data.message || "Account created successfully.")
    } catch {
      setErrorMsg("Network error while creating your account. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayoutShell
      title="Create your CampusFixIt account"
      subtitle="Register with your institutional email to submit and track campus maintenance reports."
    >
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-6">
          {successMsg ? (
            <div className="space-y-4 text-center py-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">Registration Complete</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{successMsg}</p>
              <div className="pt-2 flex flex-col gap-2">
                <Button asChild className="w-full h-11 font-semibold">
                  <Link href="/login">Continue to Sign In</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/verify-email">Email Verification Help</Link>
                </Button>
              </div>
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
                <label htmlFor="signup-name" className="text-xs font-semibold text-foreground block">
                  Full Name
                </label>
                <Input
                  id="signup-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aryan Yadav"
                  required
                  minLength={2}
                  disabled={submitting}
                  className="h-11"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-email" className="text-xs font-semibold text-foreground block">
                  Institutional Email
                </label>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@college.edu"
                  required
                  disabled={submitting}
                  className="h-11"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="signup-campus-id" className="text-xs font-semibold text-foreground block">
                    Student / Campus ID <span className="text-muted-foreground font-normal">(Optional)</span>
                  </label>
                  <Input
                    id="signup-campus-id"
                    value={campusId}
                    onChange={(e) => setCampusId(e.target.value)}
                    placeholder="STU-2026-01"
                    disabled={submitting}
                    className="h-11"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="signup-dept" className="text-xs font-semibold text-foreground block">
                    Department <span className="text-muted-foreground font-normal">(Optional)</span>
                  </label>
                  <select
                    id="signup-dept"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    disabled={submitting}
                    className="w-full h-11 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
                  >
                    <option value="">Select department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-password" className="text-xs font-semibold text-foreground block">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="signup-password"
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
                {password.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={cn(
                            "h-1.5 rounded-full transition-colors",
                            strength.score >= step ? strength.color : "bg-muted"
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Password strength: <span className="font-semibold text-foreground">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-confirm" className="text-xs font-semibold text-foreground block">
                  Confirm Password
                </label>
                <Input
                  id="signup-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  disabled={submitting}
                  className="h-11"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" className="font-semibold text-foreground underline">
                    Terms of Use
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="font-semibold text-foreground underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <Button type="submit" disabled={submitting} className="w-full h-11 gap-2 font-semibold">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>Create Account</span>
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayoutShell>
  )
}
