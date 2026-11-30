import Link from "next/link"
import {
  GraduationCap,
  Shield,
  Wrench,
  ArrowRight,
  CheckCircle2,
} from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const WORKFLOW_STATES = [
  { state: "SUBMITTED", desc: "Initial report created by student or faculty." },
  { state: "VERIFIED", desc: "Confirmed by department administrator." },
  { state: "ASSIGNED", desc: "Dispatched to maintenance staff with SLA deadline." },
  { state: "IN_PROGRESS", desc: "Technician actively working on repair." },
  { state: "RESOLVED", desc: "Repair finished with AFTER photo evidence." },
  { state: "CLOSED", desc: "Confirmed closed or auto-closed after 48h." },
]

const JOURNEYS = [
  {
    id: "reporter",
    title: "Student / Reporter Journey",
    subtitle: "From spotting campus damage to confirming the repair.",
    icon: GraduationCap,
    steps: [
      "Create an account or sign in with your campus credentials.",
      "Open Report Damage from the dashboard or navigation.",
      "Select the issue category (e.g., Electrical, Plumbing, Furniture).",
      "Choose the exact building, floor, and room.",
      "Add a clear description and upload BEFORE photo evidence.",
      "Submit the report and receive your unique Ticket ID.",
      "Track live progress in My Reports as status updates occur.",
      "Review notifications and comments from maintenance or admins.",
      "Inspect AFTER photo evidence once the issue is resolved.",
    ],
  },
  {
    id: "admin",
    title: "Administrator Journey",
    subtitle: "Triage, department routing, and SLA oversight.",
    icon: Shield,
    steps: [
      "Receive newly submitted reports in your department's Admin Triage queue.",
      "Review description, location details, and BEFORE photos.",
      "Verify valid reports or reject invalid/duplicate ones with a required reason.",
      "Assign the verified report to an eligible maintenance technician.",
      "Monitor SLA deadlines and overdue tickets across your department.",
      "Track active work progress and inspect resolution notes.",
      "Review analytics and audit logs to improve campus maintenance.",
    ],
  },
  {
    id: "staff",
    title: "Maintenance Staff Journey",
    subtitle: "Executing assigned repairs with verifiable proof.",
    icon: Wrench,
    steps: [
      "Receive assignment in the Staff Tasks dashboard.",
      "Review ticket location, priority, SLA due date, and BEFORE photos.",
      "Click Start Work to transition the ticket to IN_PROGRESS.",
      "Add internal or public work progress notes.",
      "Complete the physical repair on campus.",
      "Upload mandatory AFTER photo evidence showing the completed fix.",
      "Submit resolution notes and mark the task RESOLVED.",
    ],
  },
]

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <PageHeader
          title="How CampusFixIt Works"
          description="Understand the end-to-end maintenance workflow and how each campus role participates."
        >
          <Button asChild className="gap-1.5">
            <Link href="/report/new">
              <span>Report an Issue</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </PageHeader>

        {/* Visual Workflow State Diagram */}
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">Official Ticket Lifecycle</h2>
            <p className="text-xs text-muted-foreground mt-1">
              All status transitions are enforced by the server-side workflow engine. Rejected reports transition from SUBMITTED to REJECTED with a required reason.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {WORKFLOW_STATES.map((item, idx) => (
              <div
                key={item.state}
                className="relative rounded-xl border border-border bg-background p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold text-primary">{`0${idx + 1}`}</span>
                    {idx < WORKFLOW_STATES.length - 1 && (
                      <ArrowRight className="hidden lg:block h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="text-xs font-bold tracking-wide text-foreground">{item.state}</div>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Role Journeys */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {JOURNEYS.map((journey) => {
            const Icon = journey.icon
            return (
              <Card key={journey.id} className="border-border bg-card flex flex-col">
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg font-bold">{journey.title}</CardTitle>
                  <CardDescription className="text-xs">{journey.subtitle}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <ol className="space-y-3">
                    {journey.steps.map((step, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-xs text-muted-foreground">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-foreground">
                          {index + 1}
                        </span>
                        <span className="leading-relaxed pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )
          })}
        </section>

        {/* Bottom CTA */}
        <div className="rounded-2xl border border-border bg-primary/5 p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <CheckCircle2 className="h-4 w-4" />
              <span>Ready to get started?</span>
            </div>
            <h2 className="font-heading text-xl font-bold text-foreground">Have questions about how tickets work?</h2>
            <p className="text-xs text-muted-foreground">Browse our searchable FAQ or reach out through the Help Center.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline">
              <Link href="/faq">View FAQ</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
