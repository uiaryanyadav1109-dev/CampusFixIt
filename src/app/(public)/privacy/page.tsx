import Link from "next/link"
import { ArrowLeft, Shield, Lock, Eye, Clock, Mail } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <Link href="/login">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </Button>
        </div>

        <PageHeader
          title="Privacy Notice & Institutional Data Security"
          description="How CampusFixIt collects, protects, and retains user identity, report details, and damage evidence."
        />

        <div className="space-y-6 text-sm text-foreground leading-relaxed pt-2">
          {/* Card 1 */}
          <Card className="interactive-hover">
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

          {/* Card 2 */}
          <Card className="interactive-hover">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Lock className="h-5 w-5 text-primary" />
                <span>2. Photograph Storage & Private Object Storage</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Photographs uploaded to document property damage are stored in private cloud object storage. Permanent public URLs are never generated or stored.
              </p>
              <p>
                When a report is rendered, the server generates temporary, cryptographically signed URLs valid for a maximum of 10 minutes.
                Only authenticated participants (reporters, assigned technicians, and department administrators) can access these URLs.
              </p>
              <p className="mt-2 text-foreground font-medium">
                Privacy reminder: Do not include identifiable faces or personal items in damage photographs.
              </p>
            </CardContent>
          </Card>

          {/* Card 3 */}
          <Card className="interactive-hover">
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

          {/* Card 4 */}
          <Card className="interactive-hover">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Clock className="h-5 w-5 text-primary" />
                <span>4. Data Retention & Anonymization</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Completed maintenance records are retained for 2 years after ticket closure for institutional audit and facility warranty tracking.
                Following the retention window, reporter identification is permanently stripped and replaced with anonymized former-user markers.
              </p>
            </CardContent>
          </Card>

          {/* Card 5 */}
          <Card className="interactive-hover">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Mail className="h-5 w-5 text-primary" />
                <span>5. Contact Campus Estates & Facilities</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                For privacy inquiries, data access requests, or questions regarding property records, please contact:
              </p>
              <p className="font-mono text-foreground font-semibold">
                estates-support@college.edu
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t border-border bg-card py-6 text-center text-xs text-muted-foreground mt-12">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
