"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
import { 
  Wrench, 
  ShieldAlert, 
  CheckCircle2, 
  ArrowLeft, 
  Loader2, 
  Eye, 
  EyeOff, 
  User, 
  Mail, 
  Lock, 
  Building2, 
  KeyRound,
  IdCard,
  Sparkles,
  Zap
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { ThemeToggle } from "@/components/ThemeToggle"
import { MOCK_DEPARTMENTS, type MockDepartment } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export const DEMO_PERSONAS = [
  {
    role: "REPORTER",
    label: "Student",
    name: "Aryan Yadav",
    email: "student.demo@college.edu",
    targetUrl: "/my-reports",
    badge: "Student",
    badgeClass: "bg-[#26734D]/10 text-[#26734D] dark:bg-[#70B58B]/15 dark:text-[#70B58B] border border-[#26734D]/25 dark:border-[#70B58B]/30",
  },
  {
    role: "STAFF",
    label: "Staff",
    name: "Ramesh Kumar",
    email: "staff.demo@college.edu",
    targetUrl: "/staff/tasks",
    badge: "Maintenance",
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800",
  },
  {
    role: "ADMIN",
    label: "Admin",
    name: "Priya Sharma",
    email: "admin.demo@college.edu",
    targetUrl: "/admin/reports",
    badge: "Dept Admin",
    badgeClass: "bg-[#26845A]/10 text-[#26845A] dark:bg-[#70C99A]/15 dark:text-[#70C99A] border border-[#26845A]/25 dark:border-[#70C99A]/30",
  },
  {
    role: "SUPER_ADMIN",
    label: "Super Admin",
    name: "Campus Super Admin",
    email: "superadmin.demo@college.edu",
    targetUrl: "/admin/analytics",
    badge: "Super Admin",
    badgeClass: "bg-[#5685A5]/10 text-[#5685A5] dark:bg-[#85B7D6]/15 dark:text-[#85B7D6] border border-[#5685A5]/25 dark:border-[#85B7D6]/30",
  },
]

function ErrorAlert({ error }: { error: string | null }) {
  if (!error) return null

  let title = "Authentication Notice"
  let message = error

  switch (error) {
    case "AccessDenied":
    case "DomainNotAllowed":
      title = "Unauthorized Domain"
      message = "Access restricted. You must sign in using your official campus email address (@college.edu)."
      break
    case "CredentialsSignin":
      title = "Invalid Credentials"
      message = "The email/campus ID or password you entered is incorrect. Please verify and try again."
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
    case "Validation failed":
      title = "Validation Notice"
      message = "Please check your registration fields: make sure your email ends with @college.edu, passwords match and meet security criteria."
      break
    default:
      if (error.includes("college.edu") || error.includes("@")) {
        title = "Email Domain Restriction"
        message = error
      } else if (error.toLowerCase().includes("validation") || error.toLowerCase().includes("password")) {
        title = "Validation Notice"
        message = error
      } else {
        message = error.startsWith("Authentication error:") ? error : `${error}`
      }
  }

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive animate-in fade-in"
    >
      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
      <div>
        <strong className="font-semibold block">{title}</strong>
        <p className="mt-0.5 leading-relaxed">{message}</p>
      </div>
    </div>
  )
}

function AuthContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const errorParam = searchParams.get("error")
  const callbackUrl = searchParams.get("callbackUrl") || "/"

  const [activeTab, setActiveTab] = React.useState<"signin" | "signup" | "forgot">("signin")
  const [loadingProvider, setLoadingProvider] = React.useState<string | null>(null)
  const [authError, setAuthError] = React.useState<string | null>(null)
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null)

  // Sign In Form State
  const [signInIdentifier, setSignInIdentifier] = React.useState("")
  const [signInPassword, setSignInPassword] = React.useState("")
  const [showSignInPassword, setShowSignInPassword] = React.useState(false)

  // Sign Up Form State
  const [signUpName, setSignUpName] = React.useState("")
  const [signUpEmail, setSignUpEmail] = React.useState("")
  const [signUpCampusId, setSignUpCampusId] = React.useState("")
  const [signUpDepartment, setSignUpDepartment] = React.useState("")
  const [signUpPassword, setSignUpPassword] = React.useState("")
  const [signUpConfirmPassword, setSignUpConfirmPassword] = React.useState("")
  const [showSignUpPassword, setShowSignUpPassword] = React.useState(false)
  const [agreeTerms, setAgreeTerms] = React.useState(false)

  // Forgot Password Form State
  const [forgotEmail, setForgotEmail] = React.useState("")

  // SSO Action
  const handleSSOSignIn = async (provider: "google" | "microsoft-entra-id", key: "google" | "microsoft") => {
    try {
      setAuthError(null)
      setLoadingProvider(key)
      await signIn(provider, { callbackUrl })
    } catch (err) {
      console.error(`Sign in error with ${provider}:`, err)
      setLoadingProvider(null)
      setAuthError("Failed to initiate Single Sign-On.")
    }
  }

  // Credentials Sign In
  const handleCredentialsSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)

    if (!signInIdentifier.trim() || !signInPassword) {
      setAuthError("Please enter both your campus email/ID and password.")
      return
    }

    try {
      setLoadingProvider("credentials")
      const result = await signIn("credentials", {
        redirect: false,
        emailOrCampusId: signInIdentifier.trim(),
        password: signInPassword,
        callbackUrl,
      })

      if (result?.error) {
        setAuthError("Invalid credentials or inactive account.")
        setLoadingProvider(null)
      } else {
        router.push(callbackUrl)
        router.refresh()
      }
    } catch (err) {
      console.error("Credentials error:", err)
      setAuthError("Unable to sign in. Please verify your credentials.")
      setLoadingProvider(null)
    }
  }

  // Demo 1-Click Role Sign In
  const handleDemoSignIn = async (demo: typeof DEMO_PERSONAS[number]) => {
    try {
      setAuthError(null)
      setLoadingProvider(`demo-${demo.role}`)
      setSignInIdentifier(demo.email)
      setSignInPassword("DemoPass2026!")

      const result = await signIn("credentials", {
        redirect: false,
        emailOrCampusId: demo.email,
        password: "DemoPass2026!",
        callbackUrl: demo.targetUrl,
      })

      if (result?.error) {
        setAuthError("Failed to initiate demo session.")
        setLoadingProvider(null)
      } else {
        router.push(demo.targetUrl)
        router.refresh()
      }
    } catch (err) {
      console.error("Demo sign-in error:", err)
      setAuthError("Failed to sign in as demo user.")
      setLoadingProvider(null)
    }
  }

  // Register Form Submit
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setSuccessMessage(null)

    if (!signUpName.trim() || !signUpEmail.trim() || !signUpPassword) {
      setAuthError("Please fill out all required fields.")
      return
    }

    if (!signUpEmail.trim().toLowerCase().endsWith("@college.edu")) {
      setAuthError("Registration requires an official campus email address ending in @college.edu (e.g. yourname@college.edu).")
      return
    }

    if (signUpPassword.length < 8) {
      setAuthError("Password must be at least 8 characters long.")
      return
    }

    if (!/[A-Z]/.test(signUpPassword) || !/[a-z]/.test(signUpPassword) || !/[0-9]/.test(signUpPassword)) {
      setAuthError("Password must contain at least one uppercase letter, one lowercase letter, and one number.")
      return
    }

    if (signUpPassword !== signUpConfirmPassword) {
      setAuthError("Passwords do not match.")
      return
    }

    if (!agreeTerms) {
      setAuthError("You must agree to the institutional IT policy and privacy notice.")
      return
    }

    try {
      setLoadingProvider("register")
      const response = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: signUpName.trim(),
          email: signUpEmail.trim(),
          campusId: signUpCampusId.trim() || undefined,
          departmentId: signUpDepartment || undefined,
          password: signUpPassword,
          confirmPassword: signUpConfirmPassword,
          agreedToTerms: true,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        let errorMsg = data.error?.message || "Registration failed. Please check your details."
        if (data.error?.details && Array.isArray(data.error.details) && data.error.details.length > 0) {
          errorMsg = data.error.details.map((d: { message: string }) => d.message).join(" • ")
        }
        setAuthError(errorMsg)
        setLoadingProvider(null)
        return
      }

      setSuccessMessage("Account created successfully! You can now sign in with your credentials.")
      setActiveTab("signin")
      setSignInIdentifier(signUpEmail.trim())
      setLoadingProvider(null)
    } catch (err) {
      console.error("Registration error:", err)
      setAuthError("Unable to register account. Please try again.")
      setLoadingProvider(null)
    }
  }

  // Forgot Password Submit
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)

    if (!forgotEmail.trim()) {
      setAuthError("Please enter your campus email address.")
      return
    }

    try {
      setLoadingProvider("forgot")
      const response = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      })

      const data = await response.json()
      setSuccessMessage(data.message || "Password reset instructions have been dispatched if the account exists.")
      setActiveTab("signin")
      setLoadingProvider(null)
    } catch (err) {
      console.error("Forgot password error:", err)
      setAuthError("Unable to process request.")
      setLoadingProvider(null)
    }
  }

  return (
    <Card className="w-full max-w-lg border-border bg-card shadow-card">
      <CardHeader className="text-center pb-4">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
          <Wrench className="h-6 w-6" aria-hidden="true" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          CampusFixIt Portal
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground mt-1">
          Institutional access for property damage reporting, work orders, and facilities tracking.
        </CardDescription>

        {/* Tab Switcher */}
        {activeTab !== "forgot" && (
          <div className="mt-5 grid grid-cols-2 rounded-xl bg-muted/70 p-1 border border-border/60">
            <button
              type="button"
              onClick={() => {
                setActiveTab("signin")
                setAuthError(null)
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === "signin"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("signup")
                setAuthError(null)
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === "signup"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create Account
            </button>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4 pt-1">
        <ErrorAlert error={errorParam || authError} />

        {successMessage && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/80 dark:bg-emerald-950/40 dark:border-emerald-800/60 p-3 text-xs text-emerald-700 dark:text-emerald-300 animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* -------------------- TAB 1: SIGN IN -------------------- */}
        {activeTab === "signin" && (
          <div className="space-y-4">
            {/* Direct Demo Access Box */}
            <div className="rounded-xl border border-primary/25 bg-gradient-to-br from-primary/5 via-card to-accent/5 p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>Direct Demo Login</span>
                </div>
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20 flex items-center gap-1">
                  <Zap className="h-2.5 w-2.5 fill-current" />
                  1-Click Access
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-tight">
                Click any role below to instantly enter the application with pre-configured permissions:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_PERSONAS.map((demo) => {
                  const isLoading = loadingProvider === `demo-${demo.role}`
                  return (
                    <button
                      key={demo.role}
                      type="button"
                      disabled={loadingProvider !== null}
                      onClick={() => handleDemoSignIn(demo)}
                      className="group flex flex-col items-start p-2.5 rounded-lg border border-border/70 bg-card hover:bg-accent/40 hover:border-primary/50 transition-all text-left shadow-2xs hover:shadow-xs disabled:opacity-60"
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1">
                          {isLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin text-primary" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          )}
                          {demo.label}
                        </span>
                        <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded", demo.badgeClass)}>
                          {demo.badge}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground truncate w-full">
                        {demo.email}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* OAuth SSO Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                className="w-full h-10 justify-center gap-2 text-xs font-medium border-border hover:bg-muted/50"
                disabled={loadingProvider !== null}
                onClick={() => handleSSOSignIn("google", "google")}
              >
                {loadingProvider === "google" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                )}
                <span>Google SSO</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full h-10 justify-center gap-2 text-xs font-medium border-border hover:bg-muted/50"
                disabled={loadingProvider !== null}
                onClick={() => handleSSOSignIn("microsoft-entra-id", "microsoft")}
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
                <span>Microsoft SSO</span>
              </Button>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-border" />
              <span className="bg-card px-3 text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">
                or sign in with password
              </span>
            </div>

            {/* Credentials Sign In Form */}
            <form onSubmit={handleCredentialsSignIn} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Campus Email or Campus ID
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="student@college.edu or STU-2026-001"
                    value={signInIdentifier}
                    onChange={(e) => setSignInIdentifier(e.target.value)}
                    className="pl-9.5 text-xs sm:text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-foreground">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("forgot")
                      setAuthError(null)
                    }}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type={showSignInPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    className="pl-9.5 pr-10 text-xs sm:text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignInPassword(!showSignInPassword)}
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                    aria-label={showSignInPassword ? "Hide password" : "Show password"}
                  >
                    {showSignInPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-10 font-semibold text-xs sm:text-sm shadow-xs"
                disabled={loadingProvider !== null}
              >
                {loadingProvider === "credentials" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In with Campus Credentials</span>
                )}
              </Button>
            </form>
          </div>
        )}

        {/* -------------------- TAB 2: SIGN UP -------------------- */}
        {activeTab === "signup" && (
          <div className="space-y-4">
            {/* Quick SSO Signup options */}
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-center gap-1.5 text-xs font-medium border-border"
                onClick={() => handleSSOSignIn("google", "google")}
                disabled={loadingProvider !== null}
              >
                <span>Google</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-center gap-1.5 text-xs font-medium border-border"
                onClick={() => handleSSOSignIn("microsoft-entra-id", "microsoft")}
                disabled={loadingProvider !== null}
              >
                <span>Microsoft</span>
              </Button>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-border" />
              <span className="bg-card px-3 text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">
                or register with campus email
              </span>
            </div>

            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Full Name <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="e.g. Aryan Yadav"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    className="pl-9.5 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-foreground">
                    Campus Email Address <span className="text-destructive">*</span>
                  </label>
                  {signUpEmail.includes("@") && !signUpEmail.trim().toLowerCase().endsWith("@college.edu") && (
                    <button
                      type="button"
                      onClick={() => {
                        const localPart = signUpEmail.split("@")[0].trim()
                        setSignUpEmail(`${localPart || "user"}@college.edu`)
                        setAuthError(null)
                      }}
                      className="text-[10px] bg-primary/10 text-primary hover:bg-primary/20 px-2 py-0.5 rounded font-semibold transition-colors flex items-center gap-1"
                    >
                      Convert to @college.edu
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="yourname@college.edu"
                    value={signUpEmail}
                    onChange={(e) => {
                      setSignUpEmail(e.target.value)
                      if (authError) setAuthError(null)
                    }}
                    className={`pl-9.5 text-xs ${
                      signUpEmail && !signUpEmail.trim().toLowerCase().endsWith("@college.edu")
                        ? "border-destructive/80 focus-visible:ring-destructive"
                        : ""
                    }`}
                    required
                  />
                </div>
                {signUpEmail && !signUpEmail.trim().toLowerCase().endsWith("@college.edu") ? (
                  <div className="mt-1 flex items-start gap-1.5 p-2 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-[11px] animate-in fade-in">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span className="font-semibold block">Campus domain required (@college.edu)</span>
                      <span>Personal email addresses like Gmail/Yahoo are not permitted. Click "Convert to @college.edu" above or use <strong>{signUpEmail.split("@")[0] || "user"}@college.edu</strong>.</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Must be an official @college.edu institution account.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Student ID / Employee ID
                  </label>
                  <div className="relative">
                    <IdCard className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="e.g. STU-2026-081"
                      value={signUpCampusId}
                      onChange={(e) => setSignUpCampusId(e.target.value)}
                      className="pl-9.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Department Affiliation
                  </label>
                  <Select
                    value={signUpDepartment}
                    onChange={(e) => setSignUpDepartment(e.target.value)}
                    className="h-10 text-xs w-full"
                  >
                    <option value="">Select Department</option>
                    {MOCK_DEPARTMENTS.map((dept: MockDepartment) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Password <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showSignUpPassword ? "text" : "password"}
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      className="pl-9.5 pr-8 text-xs"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Confirm Password <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showSignUpPassword ? "text" : "password"}
                      placeholder="Re-enter password"
                      value={signUpConfirmPassword}
                      onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                      className="pl-9.5 pr-8 text-xs"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Show password button */}
              <button
                type="button"
                onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                className="text-[11px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                {showSignUpPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showSignUpPassword ? "Hide passwords" : "Show passwords"}</span>
              </button>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-2 pt-1">
                <input
                  type="checkbox"
                  id="agreeTerms"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded border-border text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                  required
                />
                <label htmlFor="agreeTerms" className="text-[11px] text-muted-foreground leading-relaxed cursor-pointer">
                  I agree to the campus maintenance code of conduct and acknowledge the{" "}
                  <Link href="/privacy" className="text-primary underline underline-offset-2">
                    Privacy Notice
                  </Link>
                  .
                </label>
              </div>

              {/* Role safety disclaimer */}
              <div className="rounded-lg bg-muted/40 p-2.5 text-[10px] text-muted-foreground border border-border/50">
                Notice: All self-registered student and staff accounts default to standard <strong>REPORTER</strong> role. Administrative and maintenance credentials require Estates Administrator authorization.
              </div>

              <Button
                type="submit"
                className="w-full h-10 font-semibold text-xs sm:text-sm shadow-xs"
                disabled={loadingProvider !== null}
              >
                {loadingProvider === "register" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <span>Create Campus Account</span>
                )}
              </Button>
            </form>
          </div>
        )}

        {/* -------------------- FORGOT PASSWORD VIEW -------------------- */}
        {activeTab === "forgot" && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <h3 className="font-heading text-sm font-bold text-foreground">
                Reset Campus Password
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Enter your verified institutional email address. We will generate a secure reset link valid for 1 hour.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Campus Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="student@college.edu"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="pl-9.5 text-xs sm:text-sm"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveTab("signin")
                  setAuthError(null)
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="flex-1 font-semibold"
                disabled={loadingProvider !== null}
              >
                {loadingProvider === "forgot" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>Send Reset Link</span>
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-2 border-t border-border/50 pt-3 text-center text-xs text-muted-foreground">
        <div className="flex items-center justify-between w-full">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/privacy"
            className="underline underline-offset-4 hover:text-foreground text-xs"
          >
            Privacy Notice
          </Link>
        </div>
      </CardFooter>
    </Card>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      {/* Top Bar */}
      <header className="flex h-16 items-center justify-between px-6 border-b border-border glass-header">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs transition-transform group-hover:scale-105">
            <Wrench className="h-4 w-4" />
          </div>
          <span className="font-heading text-base tracking-tight font-bold">CampusFixIt</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Form Canvas */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <React.Suspense fallback={<div className="h-80 w-full max-w-lg rounded-2xl bg-card border border-border animate-pulse shadow-card" />}>
          <AuthContent />
        </React.Suspense>
      </main>

      <footer className="border-t border-border bg-card py-4 text-center text-xs text-muted-foreground">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
