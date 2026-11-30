import Link from "next/link"
import {
  FileText,
  Clock,
  Wrench,
  UserCheck,
  UploadCloud,
  Mail,
  Info,
  HelpCircle,
  ArrowRight,
} from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const GUIDES = [
  {
    title: "Report Submission Guide",
    icon: FileText,
    steps: [
      "Open Report Damage (/report/new) after signing in.",
      "Pick the category that best matches the issue (e.g. Plumbing, Electrical).",
      "Select the building, floor, and room from the dropdowns.",
      "Describe the problem clearly and upload up to 3 BEFORE photos.",
    ],
  },
  {
    title: "Report Tracking Guide",
    icon: Clock,
    steps: [
      "Visit My Reports (/my-reports) to view all tickets you submitted.",
      "Use the search bar or status tabs to locate a specific ticket ID.",
      "Click a ticket to open /reports/[id] and inspect its full StatusHistory timeline.",
      "Review AFTER photos once the ticket reaches RESOLVED.",
    ],
  },
  {
    title: "Staff Workflow Guide",
    icon: Wrench,
    steps: [
      "Sign in with your STAFF account and open Staff Tasks (/staff/tasks).",
      "Inspect assigned work orders, priority badges, and SLA deadlines.",
      "Click Start Work to transition a ticket to IN_PROGRESS.",
      "Upload mandatory AFTER photo evidence and repair notes to mark RESOLVED.",
    ],
  },
  {
    title: "Account & Sign-In Help",
    icon: UserCheck,
    steps: [
      "Use your institutional email and password or configured SSO provider on /login.",
      "If you forgot your password, click 'Forgot Password' on /login to request a reset link.",
      "Update your profile name or notification preferences in /profile and /settings.",
    ],
  },
]

export default function ContactHelpPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <PageHeader
          title="Help & Support Center"
          description="How-to guides, upload troubleshooting, and institutional support resources for CampusFixIt."
        >
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/faq">
              <HelpCircle className="h-4 w-4" />
              <span>Browse FAQs</span>
            </Link>
          </Button>
        </PageHeader>

        {/* How-To Guides */}
        <section className="space-y-4">
          <h2 className="font-heading text-xl font-bold text-foreground">Quick How-To Guides</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {GUIDES.map((guide) => {
              const Icon = guide.icon
              return (
                <Card key={guide.title} className="border-border bg-card">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                      <Icon className="h-5 w-5 text-primary" />
                      <span>{guide.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ol className="space-y-2 text-xs text-muted-foreground list-decimal pl-4">
                      {guide.steps.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Upload Troubleshooting & Contact Channels */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <UploadCloud className="h-5 w-5 text-primary" />
                <span>Photo Upload Troubleshooting</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Steps to resolve common image upload issues on mobile or desktop.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs text-muted-foreground leading-relaxed">
              <p>• Use standard image formats: JPEG, PNG, or WebP.</p>
              <p>• Keep each photo within the allowed file size limit (typically 5 MB).</p>
              <p>• Ensure camera/file permissions are enabled in your browser settings.</p>
              <p>• If a signed upload times out on slow campus Wi-Fi, retry the upload or select a compressed image.</p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Mail className="h-5 w-5 text-primary" />
                <span>Institutional Support Contact</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Reach out to campus facilities or IT administration for urgent assistance.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-muted-foreground leading-relaxed">
              <div>
                <p className="font-semibold text-foreground">Campus Facilities Helpdesk</p>
                <p>Email: facilities-support@college.edu</p>
                <p>Hours: Monday – Saturday, 08:30 AM – 06:00 PM</p>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 flex items-start gap-2.5">
                <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Support Ticket Form (Pending):</strong> An in-app support request submission endpoint is not yet implemented. For urgent facility hazards, submit a <strong className="text-foreground">CRITICAL</strong> priority report or contact Facilities directly.
                </p>
              </div>
              <Button asChild size="sm" className="gap-1.5">
                <Link href="/report/new">
                  <span>Submit a Damage Report</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
