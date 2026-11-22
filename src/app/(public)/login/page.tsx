"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Wrench, Shield, AlertCircle, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { ThemeToggle } from "@/components/ThemeToggle"

export default function LoginPage() {
  const router = useRouter()
  const [isLoadingGoogle, setIsLoadingGoogle] = React.useState(false)
  const [isLoadingMicrosoft, setIsLoadingMicrosoft] = React.useState(false)
  const [authError, setAuthError] = React.useState<string | null>(null)

  const handleSignInGoogle = () => {
    setIsLoadingGoogle(true)
    setAuthError(null)
    // Note: In development/demo, redirects to the application portal
    setTimeout(() => {
      router.push("/my-reports")
    }, 800)
  }

  const handleSignInMicrosoft = () => {
    setIsLoadingMicrosoft(true)
    setAuthError(null)
    setTimeout(() => {
      router.push("/my-reports")
    }, 800)
  }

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
        <Card className="w-full max-w-md border-border shadow-md">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Shield className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">
              Sign In to CampusFixIt
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              Use your verified institutional account to report property damage or access facilities management.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {authError && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div className="space-y-3">
              {/* Google SSO Button */}
              <Button
                variant="outline"
                className="w-full h-11 justify-center gap-3 font-medium border-border hover:bg-muted/50"
                onClick={handleSignInGoogle}
                disabled={isLoadingGoogle || isLoadingMicrosoft}
              >
                {isLoadingGoogle ? (
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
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
                <span>Sign in with Google</span>
              </Button>

              {/* Microsoft Entra ID Button */}
              <Button
                variant="outline"
                className="w-full h-11 justify-center gap-3 font-medium border-border hover:bg-muted/50"
                onClick={handleSignInMicrosoft}
                disabled={isLoadingGoogle || isLoadingMicrosoft}
              >
                {isLoadingMicrosoft ? (
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 23 23" aria-hidden="true">
                    <path fill="#f35325" d="M1 1h10v10H1z" />
                    <path fill="#81bc06" d="M12 1h10v10H12z" />
                    <path fill="#05a6f0" d="M1 12h10v10H1z" />
                    <path fill="#ffba08" d="M12 12h10v10H12z" />
                  </svg>
                )}
                <span>Sign in with Microsoft</span>
              </Button>
            </div>

            <div className="rounded-lg bg-muted/50 p-3 text-center border border-border/50">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Campus email required. Only email addresses ending in{" "}
                <strong className="text-foreground font-semibold">@college.edu</strong> are permitted. New accounts default to the{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-[10px] font-mono">REPORTER</code> role.
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 pt-2 text-center text-xs text-muted-foreground border-t border-border/40">
            <Link href="/privacy" className="hover:underline text-primary">
              Institutional Privacy Policy & Data Retention Notice
            </Link>
            <Link href="/" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to CampusFixIt Homepage</span>
            </Link>
          </CardFooter>
        </Card>
      </main>
    </div>
  )
}
