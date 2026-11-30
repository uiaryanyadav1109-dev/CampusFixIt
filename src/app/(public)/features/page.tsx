import Link from "next/link"
import {
  PlusCircle,
  Clock,
  Wrench,
  MessageSquareShare,
  Shield,
  Smartphone,
  CheckCircle2,
  ArrowRight,
  Info,
} from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface FeatureGroup {
  id: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  items: { name: string; detail: string; status?: "available" | "planned" }[]
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: "reporting",
    title: "Reporting",
    description: "Fast, structured damage submission built for mobile and desktop browsers.",
    icon: PlusCircle,
    items: [
      {
        name: "Guided 4-Step Report Wizard",
        detail: "Select category, building/floor/room, description, urgency, and photo evidence in under a minute.",
      },
      {
        name: "Photo Evidence & Camera Support",
        detail: "Capture photos directly from your device camera or upload image files via signed private S3 URLs.",
      },
      {
        name: "Cascading Location Selection",
        detail: "Choose active campus buildings, floors, and rooms directly from master data.",
      },
      {
        name: "Category & Priority Selection",
        detail: "Categories automatically map to default departments and priorities, with urgency selection where permitted.",
      },
      {
        name: "Unique Ticket ID Generation",
        detail: "Every report receives a sequential institutional ticket number (e.g. CPD-2026-00001).",
      },
    ],
  },
  {
    id: "tracking",
    title: "Tracking",
    description: "Clear visibility from submission through resolution and closure.",
    icon: Clock,
    items: [
      {
        name: "Live Status Tracking",
        detail: "Follow reports through SUBMITTED, VERIFIED, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED, or REJECTED.",
      },
      {
        name: "Full Status Timeline",
        detail: "View timestamped status changes, actor roles, and notes recorded in StatusHistory.",
      },
      {
        name: "Department Assignment Visibility",
        detail: "See which maintenance department is responsible for resolving your report.",
      },
      {
        name: "Resolution Evidence",
        detail: "Compare BEFORE damage photos with AFTER repair photos once maintenance completes the work.",
      },
    ],
  },
  {
    id: "maintenance",
    title: "Maintenance Management",
    description: "Focused work queues and accountability tools for campus technicians.",
    icon: Wrench,
    items: [
      {
        name: "Staff Task Dashboard",
        detail: "Dedicated queue showing assigned, in-progress, overdue, and completed tasks.",
      },
      {
        name: "Task Assignment & SLA Deadlines",
        detail: "Technicians see priority badges and SLA due dates calculated with campus business hours.",
      },
      {
        name: "Start Work & Progress Notes",
        detail: "Transition assigned tasks to IN_PROGRESS and record technical notes.",
      },
      {
        name: "Mandatory AFTER Evidence",
        detail: "Resolving a report requires uploading AFTER repair photo evidence and completion notes.",
      },
    ],
  },
  {
    id: "community",
    title: "Community",
    description: "Campus-wide discussion feed separate from official maintenance tickets.",
    icon: MessageSquareShare,
    items: [
      {
        name: "Campus Posts & Photos",
        detail: "Share campus observations, suggestions, and photo attachments with peers.",
      },
      {
        name: "Comments, Replies & Likes",
        detail: "Engage with threaded comments, replies, and likes on community posts.",
      },
      {
        name: "Convert Post to Official Report",
        detail: "Authorized users can escalate a community post directly into a tracked maintenance ticket.",
      },
      {
        name: "Moderation & Content Reporting",
        detail: "Users can flag inappropriate posts for review by administrators.",
      },
      {
        name: "Saved Posts",
        detail: "Local bookmarking support is available in the Saved Posts view; server-synced cross-device bookmarks are planned.",
        status: "planned",
      },
    ],
  },
  {
    id: "administration",
    title: "Administration",
    description: "Department-scoped triage, analytics, and platform governance.",
    icon: Shield,
    items: [
      {
        name: "Verification & Rejection Queue",
        detail: "Review incoming reports, verify validity, or reject with a required explanation.",
      },
      {
        name: "Department-Scoped Assignment",
        detail: "Admins manage reports within their own department and assign eligible staff members.",
      },
      {
        name: "SLA Monitoring & Auto-Close",
        detail: "Track overdue work orders and automatically close resolved tickets after 48 hours.",
      },
      {
        name: "Analytics & Master Data Tools",
        detail: "Inspect ticket trends, category distribution, SLA compliance, and manage buildings, categories, departments, and users.",
      },
    ],
  },
  {
    id: "accessibility",
    title: "Accessibility & Usability",
    description: "Inclusive, responsive design across phones, tablets, and desktops.",
    icon: Smartphone,
    items: [
      {
        name: "Mobile-First Interface",
        detail: "Designed to work smoothly at 320px–430px mobile widths with 44px minimum touch targets.",
      },
      {
        name: "Keyboard Navigation & Command Palette",
        detail: "Navigate with keyboard shortcuts (Ctrl/Cmd + K) and full focus indicators.",
      },
      {
        name: "Light & Dark Theme Support",
        detail: "Switch between light, dark, and system themes with WCAG-aligned contrast.",
      },
      {
        name: "Reduced Motion Support",
        detail: "Honors system prefers-reduced-motion and in-app accessibility preferences.",
      },
    ],
  },
]

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <PageHeader
          title="Platform Features"
          description="An accurate overview of CampusFixIt's reporting, tracking, maintenance, community, and administration capabilities."
        >
          <Button asChild className="gap-2">
            <Link href="/report/new">
              <PlusCircle className="h-4 w-4" />
              <span>Report an Issue</span>
            </Link>
          </Button>
        </PageHeader>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {FEATURE_GROUPS.map((group) => {
            const Icon = group.icon
            return (
              <Card key={group.id} id={group.id} className="scroll-mt-24 border-border bg-card">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold">{group.title}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">{group.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3.5">
                  {group.items.map((item) => (
                    <div key={item.name} className="flex items-start gap-2.5">
                      {item.status === "planned" ? (
                        <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{item.name}</span>
                          {item.status === "planned" && (
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                              Partial / Planned
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
          <h2 className="font-heading text-xl font-bold text-foreground">Want to see the step-by-step workflow?</h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Learn how reporters, administrators, and maintenance technicians collaborate on every ticket.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild variant="outline" className="gap-1.5">
              <Link href="/how-it-works">
                <span>How It Works</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild>
              <Link href="/login">Sign In to Workspace</Link>
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
