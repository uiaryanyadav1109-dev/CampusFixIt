import Link from "next/link"
import { ArrowLeft, FileText, ShieldAlert, CheckCircle2 } from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function TermsPage() {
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
          title="Terms of Use"
          description="Acceptable use and responsibilities for CampusFixIt users."
        />

        <div className="space-y-5">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <FileText className="h-4.5 w-4.5 text-primary" />
                <span>1. Authorized Campus Use</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed space-y-2">
              <p>
                CampusFixIt is intended exclusively for reporting campus property damage, coordinating maintenance repairs, and constructive campus facility discussions.
              </p>
              <p>
                You are responsible for actions taken under your authenticated account and must not share credentials or attempt to access unauthorized departments or tickets.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <CheckCircle2 className="h-4.5 w-4.5 text-primary" />
                <span>2. Accurate Reporting</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed space-y-2">
              <p>
                Reports should describe genuine campus property or facility issues with accurate locations and relevant photos. False, duplicate, or abusive submissions may be rejected by administrators.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <ShieldAlert className="h-4.5 w-4.5 text-primary" />
                <span>3. Moderation & Account Status</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed space-y-2">
              <p>
                Administrators reserve the right to hide or remove community posts that violate the Community Guidelines and to deactivate accounts that misuse the platform.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
