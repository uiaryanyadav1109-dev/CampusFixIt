import Link from "next/link"
import { Eye, Accessibility, Users, Wrench, ArrowRight } from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <PageHeader
          title="About CampusFixIt"
          description="Building transparent, accountable, and accessible campus property maintenance for every member of the institution."
        />

        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">Our Purpose</CardTitle>
            </CardHeader>
            <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-3">
              <p>
                CampusFixIt was built to replace fragmented repair emails, verbal reports, and untracked spreadsheets with one structured, mobile-first workflow.
              </p>
              <p>
                When a classroom projector fails, a tap leaks, or lab equipment breaks, anyone on campus can submit a report with exact room details and photos in under a minute.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">How It Improves Campus Operations</CardTitle>
            </CardHeader>
            <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-3">
              <p>
                Reports are automatically routed to the appropriate department, verified by administrators, assigned to technicians with clear SLA targets, and resolved with AFTER photo proof.
              </p>
              <p>
                Every status transition is recorded in an immutable audit trail, reducing duplicate reports and shortening repair turnaround times.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-xl font-bold text-foreground">Platform Principles</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <Eye className="h-5 w-5 text-primary mb-2" />
                <CardTitle className="text-base">Transparency</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground leading-relaxed">
                Reporters see real-time status timelines and resolution evidence, while administrators track SLA performance honestly.
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <Accessibility className="h-5 w-5 text-primary mb-2" />
                <CardTitle className="text-base">Accessibility</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground leading-relaxed">
                Designed mobile-first with keyboard navigation, screen-reader landmarks, high-contrast themes, and reduced-motion support.
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <Users className="h-5 w-5 text-primary mb-2" />
                <CardTitle className="text-base">Responsible Community Use</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground leading-relaxed">
                Campus discussions stay constructive and separate from official maintenance tickets, protected by moderation and privacy safeguards.
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Explore the platform</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                See how each role uses CampusFixIt or sign in to submit a report.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline">
              <Link href="/how-it-works">How It Works</Link>
            </Button>
            <Button asChild className="gap-1.5">
              <Link href="/login">
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
