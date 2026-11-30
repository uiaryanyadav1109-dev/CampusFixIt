import Link from "next/link"
import { ArrowLeft, Users, ShieldCheck, AlertTriangle } from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function CommunityGuidelinesPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <Link href="/community">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Campus Feed</span>
            </Link>
          </Button>
        </div>

        <PageHeader
          title="Community Guidelines"
          description="Standards for constructive, safe, and respectful participation in the CampusFixIt Campus Feed."
        />

        <div className="space-y-5">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Users className="h-4.5 w-4.5 text-primary" />
                <span>1. Keep Discussions Constructive</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Use the Campus Feed to highlight shared facility observations, suggest improvements, and coordinate constructively. Avoid harassment, personal attacks, or off-topic spam.
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <ShieldCheck className="h-4.5 w-4.5 text-primary" />
                <span>2. Protect Campus Privacy</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Do not upload photos containing identifiable faces, license plates, student IDs, or private personal information.
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <AlertTriangle className="h-4.5 w-4.5 text-primary" />
                <span>3. Official Reports vs. Community Posts</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Community posts do not automatically create maintenance tickets. For urgent repairs or formal tracking, use Report Damage (/report/new) or convert an eligible post to an official ticket.
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
