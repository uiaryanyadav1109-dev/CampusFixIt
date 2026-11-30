"use client"

import * as React from "react"
import Link from "next/link"
import { User, Mail, Building2, Shield, FileText, MessageSquare, CheckCircle2, Settings } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

interface ProfileData {
  id: string
  name: string
  email: string
  campusId: string | null
  role: string
  createdAt: string
  department: { id: string; name: string } | null
  _count: {
    reportsCreated: number
    reportsAssigned: number
    communityPosts: number
    communityComments: number
  }
}

export default function ProfilePage() {
  const [profile, setProfile] = React.useState<ProfileData | null>(null)
  const [name, setName] = React.useState("")
  const [campusId, setCampusId] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [message, setMessage] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    fetch("/api/v1/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProfileData | null) => {
        if (data) {
          setProfile(data)
          setName(data.name || "")
          setCampusId(data.campusId || "")
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, campusId: campusId || null }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error?.message || "Failed to update profile")
        return
      }
      setProfile((prev) => (prev ? { ...prev, name: data.name, campusId: data.campusId } : prev))
      setMessage("Profile updated successfully.")
    } catch {
      setError("Network error while saving profile.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="View your campus account details, role, department affiliation, and activity summary."
      >
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href="/settings">
            <Settings className="h-4 w-4" />
            <span>Account Settings</span>
          </Link>
        </Button>
      </PageHeader>

      {loading ? (
        <div className="h-48 rounded-xl bg-muted animate-pulse" />
      ) : !profile ? (
        <Card className="p-6 text-sm text-muted-foreground">Unable to load profile.</Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Edit Profile Form */}
          <Card className="lg:col-span-2 border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">Profile Information</CardTitle>
              <CardDescription className="text-xs">
                Update your display name and campus ID. Role and department are managed by administrators.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-name" className="text-xs font-semibold text-foreground">
                    Full Name
                  </label>
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-campus-id" className="text-xs font-semibold text-foreground">
                    Campus ID (Optional)
                  </label>
                  <Input
                    id="profile-campus-id"
                    value={campusId}
                    onChange={(e) => setCampusId(e.target.value)}
                    placeholder="e.g. STU-2026-104"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      <span>Email</span>
                    </div>
                    <p className="text-xs font-medium text-foreground truncate">{profile.email}</p>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                      <Shield className="h-3.5 w-3.5" />
                      <span>Role</span>
                    </div>
                    <p className="text-xs font-medium text-foreground">{profile.role.replace("_", " ")}</p>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1 sm:col-span-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>Department</span>
                    </div>
                    <p className="text-xs font-medium text-foreground">
                      {profile.department?.name || "General / Institution-wide"}
                    </p>
                  </div>
                </div>

                {message && (
                  <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{message}</span>
                  </div>
                )}
                {error && <p className="text-xs text-rose-600">{error}</p>}

                <Button type="submit" disabled={saving} className="min-h-[40px]">
                  {saving ? "Saving..." : "Save Profile"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Activity Summary */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span>Activity Summary</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <FileText className="h-4 w-4 text-primary" />
                  Reports Submitted
                </span>
                <span className="font-bold text-foreground">{profile._count.reportsCreated}</span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Community Posts
                </span>
                <span className="font-bold text-foreground">{profile._count.communityPosts}</span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Community Comments
                </span>
                <span className="font-bold text-foreground">{profile._count.communityComments}</span>
              </div>

              <p className="text-[11px] text-muted-foreground pt-2">
                Member since {new Date(profile.createdAt).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
