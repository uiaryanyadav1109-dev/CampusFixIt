"use client"

import * as React from "react"
import Link from "next/link"
import { signOut } from "next-auth/react"
import {
  Sliders,
  Palette,
  Bell,
  User,
  Lock,
  Shield,
  Accessibility,
  HelpCircle,
  AlertTriangle,
  CheckCircle2,
  Sun,
  Moon,
  Monitor,
  LogOut,
  Download,
  ArrowLeft,
  ChevronRight,
  Loader2,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { triggerOnboardingRestart } from "@/components/OnboardingTour"
import { cn } from "@/lib/utils"

type SettingsSection =
  | "general"
  | "appearance"
  | "profile"
  | "notifications"
  | "privacy"
  | "security"
  | "accessibility"
  | "help"
  | "danger"

const SECTIONS: {
  id: SettingsSection
  label: string
  description: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { id: "general", label: "General", description: "Default workspace and date format", icon: Sliders },
  { id: "appearance", label: "Appearance", description: "Light, dark, or system theme", icon: Palette },
  { id: "profile", label: "Profile", description: "Name, campus ID, and role", icon: User },
  { id: "notifications", label: "Notifications", description: "In-app and email alert controls", icon: Bell },
  { id: "privacy", label: "Privacy & Data", description: "Visibility and personal data export", icon: Shield },
  { id: "security", label: "Security", description: "Password, verification, and sessions", icon: Lock },
  { id: "accessibility", label: "Accessibility", description: "Motion, contrast, and text size", icon: Accessibility },
  { id: "help", label: "Help & Support", description: "Guides, FAQs, and campus contact", icon: HelpCircle },
  { id: "danger", label: "Danger Zone", description: "Account deactivation", icon: AlertTriangle },
]

interface SettingsState {
  theme: "light" | "dark" | "system"
  dateFormat: "locale" | "iso" | "short"
  defaultDashboard: "/dashboard" | "/my-reports" | "/community" | "/staff/dashboard" | "/admin"
  reducedMotion: boolean
  highContrast: boolean
  textScale: "normal" | "large"
  inAppNotifications: boolean
  emailNotifications: boolean
  notifyStatusUpdates: boolean
  notifyAssignments: boolean
  notifyCommunityReplies: boolean
  notifySlaEscalations: boolean
}

const DEFAULT_SETTINGS: SettingsState = {
  theme: "system",
  dateFormat: "locale",
  defaultDashboard: "/dashboard",
  reducedMotion: false,
  highContrast: false,
  textScale: "normal",
  inAppNotifications: true,
  emailNotifications: true,
  notifyStatusUpdates: true,
  notifyAssignments: true,
  notifyCommunityReplies: true,
  notifySlaEscalations: true,
}

function syncDomPreferences(s: SettingsState) {
  if (typeof window === "undefined") return
  const root = document.documentElement

  if (s.theme === "system") {
    localStorage.removeItem("theme")
    root.classList.toggle("dark", window.matchMedia("(prefers-color-scheme: dark)").matches)
  } else {
    localStorage.setItem("theme", s.theme)
    root.classList.toggle("dark", s.theme === "dark")
  }

  localStorage.setItem("campusfixit_reduced_motion", String(s.reducedMotion))
  root.classList.toggle("reduce-motion", s.reducedMotion)

  localStorage.setItem("campusfixit_high_contrast", String(s.highContrast))
  root.classList.toggle("high-contrast", s.highContrast)

  localStorage.setItem("campusfixit_text_scale", s.textScale)
  if (s.textScale === "large") {
    root.setAttribute("data-text-scale", "large")
  } else {
    root.removeAttribute("data-text-scale")
  }
}

export default function SettingsCenterPage() {
  const [activeSection, setActiveSection] = React.useState<SettingsSection>("general")
  const [mobileShowDetail, setMobileShowDetail] = React.useState(false)

  const [settings, setSettings] = React.useState<SettingsState>(DEFAULT_SETTINGS)
  const [meta, setMeta] = React.useState({
    emailConfigured: false,
    emailVerified: false,
    hasPassword: false,
    activeDbSessions: 0,
  })
  const [loading, setLoading] = React.useState(true)
  const [savingPref, setSavingPref] = React.useState(false)
  const [toast, setToast] = React.useState<string | null>(null)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  // Profile fields
  const [profileName, setProfileName] = React.useState("")
  const [profileCampusId, setProfileCampusId] = React.useState("")
  const [profileEmail, setProfileEmail] = React.useState("")
  const [profileRole, setProfileRole] = React.useState("REPORTER")
  const [profileDept, setProfileDept] = React.useState("General / Institution-wide")

  // Password change fields
  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("")

  // Deactivation fields
  const [deactivateConfirm, setDeactivateConfirm] = React.useState("")
  const [deactivatePassword, setDeactivatePassword] = React.useState("")
  const [deactivating, setDeactivating] = React.useState(false)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const loadAll = React.useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const [settingsRes, profileRes] = await Promise.all([
        fetch("/api/v1/settings"),
        fetch("/api/v1/profile"),
      ])
      if (settingsRes.ok) {
        const sData = await settingsRes.json()
        if (sData.settings) {
          const merged = { ...DEFAULT_SETTINGS, ...sData.settings }
          setSettings(merged)
          syncDomPreferences(merged)
        }
        if (sData.meta) setMeta(sData.meta)
      }
      if (profileRes.ok) {
        const pData = await profileRes.json()
        setProfileName(pData.name || "")
        setProfileCampusId(pData.campusId || "")
        setProfileEmail(pData.email || "")
        setProfileRole(pData.role || "REPORTER")
        setProfileDept(pData.department?.name || "General / Institution-wide")
      }
    } catch {
      setErrorMsg("Unable to load settings. Please retry.")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadAll()
  }, [loadAll])

  const patchSettings = async (patch: Partial<SettingsState>, successMessage: string) => {
    const previous = settings
    const optimistic = { ...settings, ...patch }
    setSettings(optimistic)
    syncDomPreferences(optimistic)
    setSavingPref(true)
    setErrorMsg(null)

    try {
      const res = await fetch("/api/v1/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
      if (!res.ok) {
        throw new Error("Failed to save preference")
      }
      showToast(successMessage)
    } catch {
      // Revert safely on failure
      setSettings(previous)
      syncDomPreferences(previous)
      setErrorMsg("Failed to save setting to server. Please try again.")
    } finally {
      setSavingPref(false)
    }
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPref(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName.trim(),
          campusId: profileCampusId.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data?.error?.message || "Failed to update profile.")
        return
      }
      showToast("Profile updated in database.")
    } catch {
      setErrorMsg("Network error while updating profile.")
    } finally {
      setSavingPref(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmNewPassword) {
      setErrorMsg("New passwords do not match.")
      return
    }
    setSavingPref(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data?.error?.message || "Unable to change password.")
        return
      }
      setCurrentPassword("")
      setNewPassword("")
      setConfirmNewPassword("")
      showToast("Password updated successfully.")
    } catch {
      setErrorMsg("Network error while changing password.")
    } finally {
      setSavingPref(false)
    }
  }

  const handleRevokeSessions = async () => {
    setSavingPref(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/v1/settings/sessions", { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
      setMeta((prev) => ({ ...prev, activeDbSessions: 0 }))
      showToast("Database session records revoked.")
    } catch {
      setErrorMsg("Unable to revoke sessions right now.")
    } finally {
      setSavingPref(false)
    }
  }

  const handleDeactivate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (deactivateConfirm !== "DEACTIVATE") {
      setErrorMsg('Please type "DEACTIVATE" to confirm.')
      return
    }
    setDeactivating(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/v1/profile/deactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: deactivateConfirm,
          password: deactivatePassword || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data?.error?.message || "Unable to deactivate account.")
        return
      }
      await signOut({ callbackUrl: "/login" })
    } catch {
      setErrorMsg("Network error while deactivating account.")
    } finally {
      setDeactivating(false)
    }
  }

  const selectSection = (id: SettingsSection) => {
    setActiveSection(id)
    setMobileShowDetail(true)
    setErrorMsg(null)
  }

  const currentMeta = SECTIONS.find((s) => s.id === activeSection)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings Center"
        description="Manage your account preferences, appearance, notifications, security, and accessibility."
      >
        {savingPref && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            Saving…
          </span>
        )}
      </PageHeader>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2"
        >
          <span>{errorMsg}</span>
          <Button type="button" size="sm" variant="ghost" onClick={() => void loadAll()} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-xl bg-muted animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Desktop Sidebar / Mobile Category List */}
          <nav
            aria-label="Settings Categories"
            className={cn(
              "space-y-1",
              mobileShowDetail ? "hidden lg:block" : "block"
            )}
          >
            {SECTIONS.map((sec) => {
              const Icon = sec.icon
              const active = activeSection === sec.id
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => selectSection(sec.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors min-h-[44px]",
                    active
                      ? "lg:bg-primary lg:text-primary-foreground bg-card border border-border text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate">{sec.label}</div>
                      <div className={cn("text-[10px] font-normal truncate lg:hidden", active ? "text-muted-foreground" : "text-muted-foreground")}>
                        {sec.description}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 lg:hidden text-muted-foreground" />
                </button>
              )
            })}
          </nav>

          {/* Main Content Panel */}
          <div className={cn("lg:col-span-3 space-y-5", mobileShowDetail ? "block" : "hidden lg:block")}>
            {/* Mobile Back Button */}
            <div className="lg:hidden">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMobileShowDetail(false)}
                className="gap-1.5 text-xs -ml-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All Settings</span>
              </Button>
              <h2 className="text-base font-bold text-foreground mt-1">{currentMeta?.label}</h2>
            </div>

            {activeSection === "general" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">General Preferences</CardTitle>
                  <CardDescription className="text-xs">
                    Account-persisted workspace and formatting preferences.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="space-y-1.5 max-w-sm">
                    <label htmlFor="default-dash" className="font-semibold text-foreground block">
                      Default Workspace Page
                    </label>
                    <select
                      id="default-dash"
                      value={settings.defaultDashboard}
                      onChange={(e) =>
                        void patchSettings(
                          { defaultDashboard: e.target.value as SettingsState["defaultDashboard"] },
                          "Default workspace saved."
                        )
                      }
                      className="w-full h-11 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
                    >
                      <option value="/dashboard">Dashboard (/dashboard)</option>
                      <option value="/my-reports">My Reports (/my-reports)</option>
                      <option value="/community">Campus Feed (/community)</option>
                      {(profileRole === "STAFF" || profileRole === "ADMIN" || profileRole === "SUPER_ADMIN") && (
                        <option value="/staff/dashboard">Staff Overview (/staff/dashboard)</option>
                      )}
                      {(profileRole === "ADMIN" || profileRole === "SUPER_ADMIN") && (
                        <option value="/admin">Admin Triage (/admin)</option>
                      )}
                    </select>
                  </div>

                  <div className="space-y-1.5 max-w-sm">
                    <label htmlFor="date-fmt" className="font-semibold text-foreground block">
                      Date & Time Format
                    </label>
                    <select
                      id="date-fmt"
                      value={settings.dateFormat}
                      onChange={(e) =>
                        void patchSettings(
                          { dateFormat: e.target.value as SettingsState["dateFormat"] },
                          "Date format saved."
                        )
                      }
                      className="w-full h-11 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
                    >
                      <option value="locale">Browser Locale (Default)</option>
                      <option value="iso">ISO 8601 (YYYY-MM-DD)</option>
                      <option value="short">Compact (MM/DD/YYYY)</option>
                    </select>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/30 p-3 text-muted-foreground">
                    <strong className="text-foreground">Language:</strong> English (only supported language in this release)
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSection === "appearance" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Appearance</CardTitle>
                  <CardDescription className="text-xs">
                    Persisted to your account and applied immediately on load without theme flashing.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: "light" as const, label: "Light", icon: Sun },
                    { id: "dark" as const, label: "Dark", icon: Moon },
                    { id: "system" as const, label: "System", icon: Monitor },
                  ].map((opt) => {
                    const Icon = opt.icon
                    const selected = settings.theme === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => void patchSettings({ theme: opt.id }, `Theme updated to ${opt.label}.`)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-xs font-semibold transition-colors min-h-[88px]",
                          selected
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                        <span>{opt.label}</span>
                      </button>
                    )
                  })}
                </CardContent>
              </Card>
            )}

            {activeSection === "profile" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Profile Details</CardTitle>
                  <CardDescription className="text-xs">
                    Role and department are managed by administrators and shown read-only.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleProfileSave} className="space-y-4 max-w-md">
                    <div className="space-y-1.5">
                      <label htmlFor="s-prof-name" className="text-xs font-semibold">Full Name</label>
                      <Input
                        id="s-prof-name"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        required
                        minLength={2}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="s-prof-cid" className="text-xs font-semibold">Campus ID</label>
                      <Input
                        id="s-prof-cid"
                        value={profileCampusId}
                        onChange={(e) => setProfileCampusId(e.target.value)}
                        placeholder="Optional campus ID"
                        className="h-11"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg border border-border bg-muted/30 p-3">
                        <span className="text-muted-foreground block">Email</span>
                        <span className="font-semibold text-foreground break-all">{profileEmail}</span>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-3">
                        <span className="text-muted-foreground block">Assigned Role</span>
                        <span className="font-semibold text-foreground">{profileRole.replace("_", " ")}</span>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-3 sm:col-span-2">
                        <span className="text-muted-foreground block">Department</span>
                        <span className="font-semibold text-foreground">{profileDept}</span>
                      </div>
                    </div>
                    <Button type="submit" disabled={savingPref} className="min-h-[44px]">
                      Save Profile
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {activeSection === "notifications" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Notifications</CardTitle>
                  <CardDescription className="text-xs">
                    {meta.emailConfigured
                      ? "Manage in-app and Resend email notifications."
                      : "Manage in-app notifications. Email delivery is currently not configured on this server (RESEND_API_KEY missing)."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { key: "inAppNotifications" as const, label: "In-app notifications", desc: "Show activity badges and updates in /notifications" },
                    { key: "emailNotifications" as const, label: "Email notifications", desc: "Receive transactional ticket updates via campus email" },
                    { key: "notifyStatusUpdates" as const, label: "Report status updates", desc: "Verified, assigned, resolved, and closed transitions" },
                    { key: "notifyAssignments" as const, label: "Assignment updates", desc: "Notifications when work orders are assigned" },
                    { key: "notifyCommunityReplies" as const, label: "Community replies", desc: "Replies on community posts you follow" },
                    ...(profileRole !== "REPORTER"
                      ? [{ key: "notifySlaEscalations" as const, label: "SLA & escalation notices", desc: "Alerts for overdue tasks (Staff & Admins)" }]
                      : []),
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-4 rounded-xl border border-border p-3.5 cursor-pointer min-h-[56px]"
                    >
                      <div>
                        <div className="text-xs font-semibold text-foreground">{item.label}</div>
                        <div className="text-[11px] text-muted-foreground">{item.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings[item.key]}
                        onChange={(e) =>
                          void patchSettings({ [item.key]: e.target.checked }, "Notification preference saved.")
                        }
                        className="h-4 w-4 accent-primary shrink-0"
                      />
                    </label>
                  ))}
                </CardContent>
              </Card>
            )}

            {activeSection === "privacy" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Privacy & Personal Data</CardTitle>
                  <CardDescription className="text-xs">
                    Review how your data is scoped and export your account records.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs text-muted-foreground leading-relaxed">
                  <p>
                    • Report details and uploaded photos are visible only to you, assigned maintenance staff, and department administrators.
                  </p>
                  <p>
                    • Community posts and comments display your name to signed-in campus users.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Button asChild variant="outline" size="sm" className="min-h-[40px] gap-1.5">
                      <a href="/api/v1/profile/export" download>
                        <Download className="h-4 w-4" />
                        <span>Download My Data (JSON)</span>
                      </a>
                    </Button>
                    <Button asChild variant="ghost" size="sm" className="min-h-[40px]">
                      <Link href="/privacy">Privacy Policy</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSection === "security" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Security & Sessions</CardTitle>
                  <CardDescription className="text-xs">
                    Email verification status, password management, and session controls.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-border bg-muted/30 p-3">
                      <span className="text-muted-foreground block">Email Verification</span>
                      <span className="font-semibold text-foreground">
                        {meta.emailVerified ? "Verified" : "Pending verification"}
                      </span>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/30 p-3">
                      <span className="text-muted-foreground block">Tracked DB Sessions</span>
                      <span className="font-semibold text-foreground">{meta.activeDbSessions}</span>
                    </div>
                  </div>

                  {meta.hasPassword ? (
                    <form onSubmit={handlePasswordChange} className="space-y-3 max-w-md border-t border-border pt-4">
                      <h3 className="text-xs font-bold text-foreground">Change Password</h3>
                      <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current password"
                        required
                        className="h-11"
                        aria-label="Current password"
                      />
                      <Input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        required
                        minLength={8}
                        className="h-11"
                        aria-label="New password"
                      />
                      <Input
                        type="password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Confirm new password"
                        required
                        minLength={8}
                        className="h-11"
                        aria-label="Confirm new password"
                      />
                      <Button type="submit" disabled={savingPref} className="min-h-[44px]">
                        Update Password
                      </Button>
                    </form>
                  ) : (
                    <p className="text-xs text-muted-foreground border-t border-border pt-4">
                      Password changes apply only to credential accounts; your account uses SSO or demo login.
                    </p>
                  )}

                  <div className="border-t border-border pt-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-foreground">Session Management</div>
                      <div className="text-[11px] text-muted-foreground">
                        Revoke stored database sessions or sign out of this browser.
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={handleRevokeSessions} className="min-h-[40px] text-xs">
                        Revoke DB Sessions
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => signOut({ callbackUrl: "/login" })}
                        className="min-h-[40px] gap-1.5 text-xs"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSection === "accessibility" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Accessibility</CardTitle>
                  <CardDescription className="text-xs">
                    Preferences apply across the entire website and persist to your account.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <label className="flex items-center justify-between gap-4 rounded-xl border border-border p-4 cursor-pointer min-h-[56px]">
                    <div>
                      <div className="text-xs font-semibold text-foreground">Reduced Motion</div>
                      <div className="text-[11px] text-muted-foreground">Disable transitions and animations globally.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.reducedMotion}
                      onChange={(e) =>
                        void patchSettings({ reducedMotion: e.target.checked }, "Reduced motion preference saved.")
                      }
                      className="h-4 w-4 accent-primary"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 rounded-xl border border-border p-4 cursor-pointer min-h-[56px]">
                    <div>
                      <div className="text-xs font-semibold text-foreground">High Contrast Borders & Labels</div>
                      <div className="text-[11px] text-muted-foreground">Increase border and muted text contrast.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.highContrast}
                      onChange={(e) =>
                        void patchSettings({ highContrast: e.target.checked }, "Contrast preference saved.")
                      }
                      className="h-4 w-4 accent-primary"
                    />
                  </label>

                  <div className="rounded-xl border border-border p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-foreground">Text Size</div>
                      <div className="text-[11px] text-muted-foreground">Adjust base font scale across all pages.</div>
                    </div>
                    <select
                      aria-label="Text Size"
                      value={settings.textScale}
                      onChange={(e) =>
                        void patchSettings(
                          { textScale: e.target.value as "normal" | "large" },
                          "Text size preference saved."
                        )
                      }
                      className="h-10 rounded-lg border border-input bg-background px-3 text-xs text-foreground"
                    >
                      <option value="normal">Standard (100%)</option>
                      <option value="large">Large (112.5%)</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSection === "help" && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Help & Support</CardTitle>
                  <CardDescription className="text-xs">
                    Quick links to guides, policies, and institutional facilities support.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Button asChild variant="outline" className="justify-start min-h-[44px]">
                      <Link href="/faq">Frequently Asked Questions</Link>
                    </Button>
                    <Button asChild variant="outline" className="justify-start min-h-[44px]">
                      <Link href="/how-it-works">How to Report & Track</Link>
                    </Button>
                    <Button asChild variant="outline" className="justify-start min-h-[44px]">
                      <Link href="/community-guidelines">Community Guidelines</Link>
                    </Button>
                    <Button asChild variant="outline" className="justify-start min-h-[44px]">
                      <Link href="/contact">Help Center & Troubleshooting</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => triggerOnboardingRestart()}
                      className="justify-start min-h-[44px] sm:col-span-2"
                    >
                      Restart Role Walkthrough
                    </Button>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-muted-foreground">
                    <strong className="text-foreground block mb-0.5">Campus Facilities Helpdesk</strong>
                    <span>Email: facilities-support@college.edu</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeSection === "danger" && (
              <Card className="border-rose-500/30 bg-rose-500/5">
                <CardHeader>
                  <CardTitle className="text-base font-bold text-rose-700 dark:text-rose-400">
                    Deactivate Account
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Deactivating your account blocks sign-in and revokes active sessions. Institutional maintenance reports and audit logs are preserved for campus records.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleDeactivate} className="space-y-3 max-w-md">
                    {meta.hasPassword && (
                      <div className="space-y-1">
                        <label htmlFor="deact-pw" className="text-xs font-semibold">
                          Confirm Current Password
                        </label>
                        <Input
                          id="deact-pw"
                          type="password"
                          value={deactivatePassword}
                          onChange={(e) => setDeactivatePassword(e.target.value)}
                          required
                          className="h-11"
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      <label htmlFor="deact-confirm" className="text-xs font-semibold">
                        Type <span className="font-mono">DEACTIVATE</span> to confirm
                      </label>
                      <Input
                        id="deact-confirm"
                        value={deactivateConfirm}
                        onChange={(e) => setDeactivateConfirm(e.target.value)}
                        placeholder="DEACTIVATE"
                        required
                        className="h-11"
                      />
                    </div>
                    <Button type="submit" variant="destructive" disabled={deactivating} className="min-h-[44px]">
                      {deactivating ? "Deactivating..." : "Deactivate My Account"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
