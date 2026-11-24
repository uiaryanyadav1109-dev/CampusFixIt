import Link from "next/link"
import { ArrowLeft, ShieldCheck, Lock, Eye, Clock, Mail } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl space-y-8">
          <div>
            <Button asChild variant="ghost" size="sm" className="gap-2 mb-4">
              <Link href="/login">
                <ArrowLeft className="h-4 w-4" />
                <span>Back to sign in</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              CampusFixIt Privacy Notice
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Last updated: November 2026. Outlines data collection, visibility controls, and retention policies.
            </p>
          </div>

          <div className="grid gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-semibold">1. Information We Collect</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>CampusFixIt collects only the essential data required to coordinate campus property repairs:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Account Identity:</strong> Full name, official campus email address, and assigned department (via Single Sign-On). No passwords are ever stored.</li>
                  <li><strong>Report Content:</strong> Damage descriptions, campus locations (building, floor, room), urgency levels, and user-submitted damage photographs.</li>
                  <li><strong>Audit Logs:</strong> Timestamps of ticket submissions, status transitions, staff assignments, and resolution notes.</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Eye className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-semibold">2. Role-Based Visibility</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>Access to report details and user identities is strictly governed by institutional role:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Reporters:</strong> Can only view and track reports they personally submitted.</li>
                  <li><strong>Maintenance Staff:</strong> Can only access reports and location details assigned specifically to them.</li>
                  <li><strong>Department Admins:</strong> Scoped strictly to reports within their assigned facility or hostel.</li>
                  <li><strong>Super Admins:</strong> Full institutional visibility for oversight, escalation, and master data management.</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Lock className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-semibold">3. Photographic Media & Private Storage</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>
                  All uploaded damage and repair verification photos are stored in private, encrypted object storage.
                  Photographs are never made public on the web; access is mediated through temporary, cryptographic signed URLs with 10-minute expiry windows.
                </p>
                <p className="mt-2 text-foreground font-medium">
                  Important: Users are advised not to include identifiable faces or personal items in damage photographs.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Clock className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-semibold">4. Data Retention & Anonymization</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>
                  Completed maintenance records are retained for 2 years after ticket closure for institutional audit and facility warranty tracking.
                  Following the retention window, reporter identification is permanently stripped and replaced with anonymized former-user markers.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Mail className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-semibold">5. Contact Campus Estates & IT</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>
                  For privacy questions, access inquiries, or to report an issue with an existing ticket, please reach out to the Campus Estates & Facility Management Office:
                </p>
                <p className="font-mono text-foreground font-semibold">
                  estates-support@campus.edu
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-background py-6 text-center text-xs text-muted-foreground">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
