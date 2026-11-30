import Link from "next/link"
import { ArrowLeft, Shield, Lock, Eye, Clock, Mail } from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
          </Button>
        </div>

        <PageHeader
          title="Privacy Notice & Institutional Data Security"
          description="How CampusFixIt collects, protects, and retains user identity, report details, and damage evidence."
        />

        <div className="space-y-6 text-sm text-foreground leading-relaxed pt-2">
          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Shield className="h-5 w-5 text-primary" />
                <span>1. Account Identity & Authentication</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                CampusFixIt collects your institutional name, email address, role, and department affiliation to route maintenance reports and enforce role-based access control.
              </p>
              <p>
                Passwords for credential accounts are stored exclusively as cryptographic hashes, and OAuth sessions use standard token verification.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Lock className="h-5 w-5 text-primary" />
                <span>2. Photograph Storage & Private Object Storage</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Photographs uploaded to document property damage are stored in private object storage. Permanent public URLs are not exposed for report evidence.
              </p>
              <p>
                When a report is viewed, the server issues short-lived, signed URLs accessible only to authorized participants (the reporter, assigned staff, and department administrators).
              </p>
              <p className="mt-2 text-foreground font-medium">
                Privacy reminder: Do not include identifiable faces or personal items in damage photographs.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Eye className="h-5 w-5 text-primary" />
                <span>3. Role-Based Scoping & Audit History</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <ul className="list-disc pl-5 space-y-1">
                <li>Reporters can view tickets they personally authored.</li>
                <li>Maintenance staff can inspect work orders assigned to their account.</li>
                <li>Department administrators can view and assign tickets scoped to their department.</li>
                <li>Status changes, assignments, and role changes are recorded in <code className="font-mono">StatusHistory</code> and <code className="font-mono">AuditLog</code>.</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Clock className="h-5 w-5 text-primary" />
                <span>4. Retention & Support</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>
                Maintenance records and audit entries are retained according to institutional facility record policies. For privacy questions, contact facilities or IT administration.
              </p>
              <div className="pt-2 flex items-center gap-2 text-foreground">
                <Mail className="h-4 w-4 text-primary" />
                <span>facilities-support@college.edu</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
