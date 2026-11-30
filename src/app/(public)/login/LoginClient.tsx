"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { signIn } from "next-auth/react"
import { Eye, EyeOff, Loader2, ShieldAlert, LogIn } from "lucide-react"
import { AuthLayoutShell } from "@/components/AuthLayoutShell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { sanitizeCallbackUrl } from "@/lib/safe-redirect"
import { getDefaultRouteForRole } from "@/lib/navigation"
import type { Role } from "@/lib/permissions"

interface LoginClientProps {
  oauthProviders: {
    google: boolean
    microsoft: boolean
  }
  demoModeEnabled: boolean
}

const DEMO_PERSONAS: Array<{ label: string; email: string; roleLabel: string }> = [
  { label: "Student", email: "student.demo@college.edu", roleLabel: "REPORTER" },
  { label: "Staff", email: "staff.demo@college.edu", roleLabel: "STAFF" },
  { label: "Admin", email: "admin.demo@college.edu", roleLabel: "ADMIN" },
  { label: "Super Admin", email: "superadmin.demo@college.edu", roleLabel: "SUPER_ADMIN" },
]

function getErrorMessage(code: string | null): string | null {
  if (!code) return null
  switch (code) {
    case "CredentialsSignin":
      return "Invalid email/campus ID or password, or your account is unverified/inactive."
    case "AccessDenied":
      return "Access denied. Only authorized institutional email addresses may sign in."
    case "OAuthAccountNotLinked":
      return "This email is already linked to another sign-in method."
    default:
      return "Unable to sign in. Please check your credentials and try again."
  }
}

export function LoginClient({ oauthProviders, demoModeEnabled }: LoginClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawCallback = searchParams.get("callbackUrl")
  const urlError = searchParams.get("error")

  const [emailOrCampusId, setEmailOrCampusId] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(() => getErrorMessage(urlError))

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    const trimmedId = emailOrCampusId.trim()
    if (!trimmedId || !password) {
      setErrorMsg("Please enter both your email/campus ID and password.")
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    try {
      const result = await signIn("credentials", {
        emailOrCampusId: trimmedId,
        password,
        redirect: false,
      })

      if (!result || result.error) {
        setErrorMsg(getErrorMessage(result?.error ?? "CredentialsSignin"))
        return
      }

      // Fetch real session to determine role-based default destination
      const sessionRes = await fetch("/api/auth/session")
      const sessionData = sessionRes.ok ? await sessionRes.json() : null
      const role = (sessionData?.user?.role as Role | undefined) ?? "REPORTER"
      const defaultDest = getDefaultRouteForRole(role)
      const destination = sanitizeCallbackUrl(rawCallback, defaultDest)

      router.push(destination)
      router.refresh()
    } catch {
      setErrorMsg("An unexpected error occurred while signing in. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoSignIn = async (email: string) => {
    if (submitting) return
    setSubmitting(true)
    setErrorMsg(null)
    try {
      const result = await signIn("credentials", {
        emailOrCampusId: email,
        password: "DemoPass2026!",
        redirect: false,
      })
      if (!result || result.error) {
        setErrorMsg("Demo sign-in is unavailable.")
        return
      }
      const sessionRes = await fetch("/api/auth/session")
      const sessionData = sessionRes.ok ? await sessionRes.json() : null
      const role = (sessionData?.user?.role as Role | undefined) ?? "REPORTER"
      router.push(sanitizeCallbackUrl(rawCallback, getDefaultRouteForRole(role)))
      router.refresh()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayoutShell
      title="Sign in to CampusFixIt"
      subtitle="Enter your institutional credentials to report issues or manage campus maintenance."
    >
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="login-identifier" className="text-xs font-semibold text-foreground block">
                Institutional Email or Campus ID
              </label>
              <Input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={emailOrCampusId}
                onChange={(e) => setEmailOrCampusId(e.target.value)}
                placeholder="name@college.edu or STU-101"
                disabled={submitting}
                required
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-foreground">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={submitting}
                  required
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

            <Button type="submit" disabled={submitting} className="w-full h-11 gap-2 font-semibold">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </>
              )}
            </Button>
          </form>

          {/* OAuth Providers — rendered ONLY when genuinely configured */}
          {(oauthProviders.google || oauthProviders.microsoft) && (
            <div className="space-y-3 pt-2">
              <div className="relative flex items-center justify-center">
                <span className="w-full border-t border-border" />
                <span className="bg-card px-2.5 text-[11px] uppercase tracking-wider text-muted-foreground shrink-0">
                  Or continue with
                </span>
                <span className="w-full border-t border-border" />
              </div>
              <div className="grid grid-cols-1 gap-2">
                {oauthProviders.google && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() =>
                      signIn("google", { callbackUrl: sanitizeCallbackUrl(rawCallback, "/dashboard") })
                    }
                    className="h-11 text-xs font-semibold"
                  >
                    Sign in with Google
                  </Button>
                )}
                {oauthProviders.microsoft && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() =>
                      signIn("microsoft-entra-id", {
                        callbackUrl: sanitizeCallbackUrl(rawCallback, "/dashboard"),
                      })
                    }
                    className="h-11 text-xs font-semibold"
                  >
                    Sign in with Microsoft Entra ID
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Non-production Demo Quick Login (strictly gated by DEMO_MODE=true) */}
          {demoModeEnabled && (
            <div className="border-t border-border pt-4 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Demo Mode Evaluation Accounts
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_PERSONAS.map((persona) => (
                  <Button
                    key={persona.email}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={() => handleDemoSignIn(persona.email)}
                    className="justify-between text-xs h-9"
                  >
                    <span>{persona.label}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">{persona.roleLabel}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-center text-xs text-muted-foreground space-y-2">
        <p>
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
        <p className="text-[11px]">
          By signing in, you agree to our{" "}
          <Link href="/terms" className="underline hover:text-foreground">
            Terms of Use
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-foreground">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </AuthLayoutShell>
  )
}
