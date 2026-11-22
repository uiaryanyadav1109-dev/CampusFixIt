import Link from "next/link"
import { ArrowLeft, Shield, Lock, Eye } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground">
            <Link href="/login">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </Button>
        </div>

        <PageHeader
          title="Privacy Notice & Data Security"
          description="How CampusFixIt handles user credentials, location telemetry, and damage evidence."
        />

        <div className="my-8 space-y-6 text-sm text-foreground leading-relaxed">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Shield className="h-5 w-5 text-primary" />
                <span>1. Data Collection & Campus SSO</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                CampusFixIt relies exclusively on official campus identity providers (Google Workspace and Microsoft Entra ID).
                Authentication is strictly gated to the permitted institution domain (e.g. <code>@college.edu</code>).
              </p>
              <p>
                We collect your institutional name, email address, role, and department affiliation. No passwords or OAuth credentials are ever stored in CampusFixIt database tables.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Lock className="h-5 w-5 text-primary" />
                <span>2. Photograph Storage & Private Object Storage</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Photographs uploaded to document property damage are stored in private S3-compatible cloud object storage (Cloudflare R2 / AWS S3).
                Permanent public URLs are never generated or stored.
              </p>
              <p>
                When a report is rendered, the server generates temporary, cryptographically signed URLs valid for a maximum of 10 minutes.
                Only authenticated participants (reporters, assigned technicians, and department administrators) can access these URLs.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Eye className="h-5 w-5 text-primary" />
                <span>3. Role-Based Scoping & Audit History</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                In strict compliance with <code>docs/SECURITY.md</code> and <code>docs/WORKFLOW.md</code>:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Reporters can only view tickets they personally authored.</li>
                <li>Maintenance staff can only inspect work orders assigned to their technician ID.</li>
                <li>Department administrators can only view and assign tickets scoped to their department.</li>
                <li>Every status change, reassignment, and priority update is immutably recorded in the <code>StatusHistory</code> and <code>AuditLog</code> tables.</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
