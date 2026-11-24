"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { signIn } from "next-auth/react"
import { Wrench, ShieldAlert, CheckCircle2, ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { ThemeToggle } from "@/components/ThemeToggle"

function ErrorAlert({ error }: { error: string | null }) {
  if (!error) return null

  let title = "Authentication Notice"
  let message = "An error occurred during authentication. Please try again."

  switch (error) {
    case "AccessDenied":
    case "DomainNotAllowed":
      title = "Unauthorized Domain"
      message = "Access restricted. You must sign in using your official campus email address (@campus.edu)."
      break
    case "InactiveAccount":
      title = "Account Inactive"
      message = "Your campus account has been deactivated. Please contact campus administration for assistance."
      break
    case "OAuthSignin":
    case "OAuthCallback":
      title = "SSO Connection Error"
      message = "Unable to connect to the authentication provider. Please verify your connection and try again."
      break
    case "Configuration":
      title = "Configuration Notice"
      message = "Authentication service is currently being configured. Please contact maintenance support."
      break
    default:
      message = `Sign-in could not be completed (${error}). Please try again.`
  }

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive dark:border-destructive/40"
    >
      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
      <div>
        <strong className="font-semibold block">{title}</strong>
        <p className="mt-0.5 leading-relaxed">{message}</p>
      </div>
    </div>
  )
}

function LoginForm() {
  const searchParams = useSearchParams()
  const error = searchParams.get("error")
  const callbackUrl = searchParams.get("callbackUrl") || "/"

  const [loadingProvider, setLoadingProvider] = React.useState<"google" | "microsoft" | null>(null)

  const handleSignIn = async (provider: "google" | "microsoft-entra-id", key: "google" | "microsoft") => {
    try {
      setLoadingProvider(key)
      await signIn(provider, { callbackUrl })
    } catch (err) {
      console.error(`Sign in error with ${provider}:`, err)
      setLoadingProvider(null)
    }
  }

  return (
    <Card className="w-full max-w-md border-border shadow-xl">
      <CardHeader className="text-center pb-4">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
          <Wrench className="h-6 w-6" aria-hidden="true" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          Sign In to CampusFixIt
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground mt-1">
          Use your verified institutional account to report property damage or access facilities management.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <ErrorAlert error={error} />

        {/* Domain Restriction Notice */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
            <span>Campus Single Sign-On</span>
          </div>
          <p className="leading-relaxed">
            Access is restricted to authorized campus accounts (@campus.edu). No passwords stored.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          {/* Google SSO Button */}
          <Button
            type="button"
            variant="outline"
            className="w-full h-11 justify-center gap-3 font-medium text-xs sm:text-sm border-border hover:bg-muted/50"
            disabled={loadingProvider !== null}
            onClick={() => handleSignIn("google", "google")}
          >
            {loadingProvider === "google" ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>Continue with Google</span>
          </Button>

          {/* Microsoft Entra ID Button */}
          <Button
            type="button"
            variant="outline"
            className="w-full h-11 justify-center gap-3 font-medium text-xs sm:text-sm border-border hover:bg-muted/50"
            disabled={loadingProvider !== null}
            onClick={() => handleSignIn("microsoft-entra-id", "microsoft")}
          >
            {loadingProvider === "microsoft" ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 23 23" aria-hidden="true">
                <path fill="#f35325" d="M1 1h10v10H1z" />
                <path fill="#81bc06" d="M12 1h10v10H12z" />
                <path fill="#05a6f0" d="M1 12h10v10H1z" />
                <path fill="#ffba08" d="M12 12h10v10H12z" />
              </svg>
            )}
            <span>Continue with Microsoft</span>
          </Button>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-3 pt-2 text-center text-xs text-muted-foreground border-t border-border/40">
        <div className="flex items-center justify-between w-full">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link href="/privacy" className="hover:underline text-primary">
            Privacy Notice
          </Link>
        </div>
      </CardFooter>
    </Card>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top Bar */}
      <header className="flex h-16 items-center justify-between px-6 border-b border-border">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Wrench className="h-4 w-4" />
          </div>
          <span className="text-base tracking-tight">CampusFixIt</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Login Canvas */}
      <main className="flex-1 flex items-center justify-center p-4">
        <React.Suspense fallback={<div className="h-64 w-80 rounded-xl bg-card border border-border animate-pulse" />}>
          <LoginForm />
        </React.Suspense>
      </main>

      <footer className="border-t border-border bg-background py-4 text-center text-xs text-muted-foreground">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
