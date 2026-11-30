"use client"

import * as React from "react"
import Link from "next/link"
import { X, ArrowRight, ArrowLeft, CheckCircle2, Compass } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Role } from "@/lib/permissions"

interface OnboardingStep {
  title: string
  description: string
  href: string
  actionLabel: string
}

const ROLE_STEPS: Record<Role, OnboardingStep[]> = {
  REPORTER: [
    {
      title: "Report Damage in Under a Minute",
      description:
        "Use Report Damage to choose a category, pick the building/floor/room (or scan a facility QR code), and attach photo evidence. Unfinished reports autosave to Saved Drafts.",
      href: "/report/new",
      actionLabel: "Open Report Wizard",
    },
    {
      title: "Track Progress & Notifications",
      description:
        "Follow every ticket in My Reports or Track Reports. Persistent alerts in Notifications keep you updated as your ticket moves from Submitted to Resolved.",
      href: "/track",
      actionLabel: "Go to Track Reports",
    },
    {
      title: "Campus Locations & Community Feed",
      description:
        "Browse registered buildings in Campus Locations or share campus facility observations and upvote posts in Campus Feed.",
      href: "/community",
      actionLabel: "Explore Campus Feed",
    },
  ],
  STAFF: [
    {
      title: "Manage Assigned Maintenance Tasks",
      description:
        "Your Staff Overview and My Tasks queues list all work orders assigned to you along with priority badges and SLA deadlines.",
      href: "/staff/tasks",
      actionLabel: "Open My Tasks",
    },
    {
      title: "Start Work & Upload AFTER Evidence",
      description:
        "Mark tasks In Progress when you begin repairs. Resolving a ticket requires uploading mandatory AFTER repair photo evidence and completion notes.",
      href: "/staff/dashboard",
      actionLabel: "View Staff Overview",
    },
    {
      title: "Stay Ahead of SLA Deadlines",
      description:
        "Check overdue alerts in your task queue and Notifications so urgent campus repairs are completed on time.",
      href: "/notifications",
      actionLabel: "View Notifications",
    },
  ],
  ADMIN: [
    {
      title: "Verify & Assign Department Reports",
      description:
        "Review incoming Submitted reports in Admin Triage, verify valid issues (or reject with a reason), and assign eligible maintenance staff.",
      href: "/admin",
      actionLabel: "Open Admin Triage",
    },
    {
      title: "Monitor Analytics & Staff Workload",
      description:
        "Track resolution velocity, SLA compliance, and location hotspots in Analytics, and inspect department technicians in Staff Management.",
      href: "/admin/analytics",
      actionLabel: "View Analytics",
    },
    {
      title: "Moderate Community Discussions",
      description:
        "Review flagged community posts and enforce CampusFixIt Community Guidelines in the Moderation queue.",
      href: "/admin/moderation",
      actionLabel: "Open Moderation",
    },
  ],
  SUPER_ADMIN: [
    {
      title: "Global Operations & Triage",
      description:
        "Oversee reports, SLA performance, and department assignments across the entire campus from Admin Triage and Analytics.",
      href: "/admin",
      actionLabel: "Open Global Triage",
    },
    {
      title: "Manage Master Data & Users",
      description:
        "Configure departments, issue categories, campus buildings/rooms, and user roles safely in Master Data & Users.",
      href: "/admin/settings",
      actionLabel: "Open Master Data",
    },
    {
      title: "Audit Logs & System Health",
      description:
        "Inspect immutable workflow and security audit logs and verify live service status in System Health.",
      href: "/admin/audit",
      actionLabel: "View Audit Logs",
    },
  ],
}

export const RESTART_ONBOARDING_EVENT = "campusfixit:restart-onboarding"

export function triggerOnboardingRestart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(RESTART_ONBOARDING_EVENT))
  }
}

export function OnboardingTour({ role, isAuthenticated }: { role: Role; isAuthenticated: boolean }) {
  const storageKey = `campusfixit_onboarding_v1_${role}`
  const [open, setOpen] = React.useState(false)
  const [stepIndex, setStepIndex] = React.useState(0)

  React.useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return
    const done = localStorage.getItem(storageKey)
    if (!done) {
      const timer = setTimeout(() => setOpen(true), 0)
      return () => clearTimeout(timer)
    }
  }, [isAuthenticated, storageKey])

  React.useEffect(() => {
    const handleRestart = () => {
      setStepIndex(0)
      setOpen(true)
    }
    window.addEventListener(RESTART_ONBOARDING_EVENT, handleRestart)
    return () => window.removeEventListener(RESTART_ONBOARDING_EVENT, handleRestart)
  }, [])

  const completeTour = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, "done")
    }
    setOpen(false)
  }

  if (!open || !isAuthenticated) return null

  const steps = ROLE_STEPS[role] || ROLE_STEPS.REPORTER
  const current = steps[stepIndex] || steps[0]
  const progressPercent = Math.round(((stepIndex + 1) / steps.length) * 100)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                {role.replace("_", " ")} Walkthrough · {stepIndex + 1} of {steps.length}
              </span>
              <h2 id="onboarding-title" className="text-base font-bold text-foreground">
                {current.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={completeTour}
            className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
            aria-label="Skip walkthrough"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {current.description}
        </p>

        <div className="flex items-center justify-between border-t border-border pt-4 gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={completeTour} className="text-xs">
            Skip
          </Button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="gap-1 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            )}

            <Button asChild variant="outline" size="sm" onClick={completeTour} className="text-xs">
              <Link href={current.href}>{current.actionLabel}</Link>
            </Button>

            {stepIndex < steps.length - 1 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                className="gap-1 text-xs font-semibold"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={completeTour} className="gap-1 text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finish
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
