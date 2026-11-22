import Link from "next/link"
import { 
  PlusCircle, 
  FileText, 
  ListTodo, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  Sparkles,
  Smartphone
} from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-muted/50 to-background py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Campus Property Damage Reporting & Tracking</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Report campus damage in <br className="hidden sm:inline" />
              <span className="text-primary">under 60 seconds</span>.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Broken benches, leaking washroom taps, faulty lab equipment, or flickering lights?
              Submit a report from your phone and track repairs from submission to resolution.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto gap-2 px-6 font-semibold">
                <Link href="/report/new">
                  <PlusCircle className="h-5 w-5" />
                  <span>Report Damage Now</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto gap-2">
                <Link href="/my-reports">
                  <FileText className="h-5 w-5" />
                  <span>Track My Reports</span>
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* 4 Workflows Quick Access Grid */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Explore Core Campus Workflows
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Tailored interfaces designed for students, faculty, maintenance teams, and facility administrators.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {/* Screen 1: Submit */}
              <Card className="flex flex-col justify-between transition-shadow hover:shadow-lg border-border">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 mb-2">
                    <PlusCircle className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg font-bold">1. Submit Damage</CardTitle>
                  <CardDescription className="text-xs">
                    4-step mobile wizard: category tiles, cascading location, photos & urgency.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs">
                    <Link href="/report/new">
                      <span>Launch Wizard</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Screen 2: Track */}
              <Card className="flex flex-col justify-between transition-shadow hover:shadow-lg border-border">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 mb-2">
                    <FileText className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg font-bold">2. Track Reports</CardTitle>
                  <CardDescription className="text-xs">
                    View submitted tickets, audit timelines, inspect photos, and participate in discussion.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs">
                    <Link href="/my-reports">
                      <span>View My Reports</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Screen 3: Staff Tasks */}
              <Card className="flex flex-col justify-between transition-shadow hover:shadow-lg border-border">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 mb-2">
                    <ListTodo className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg font-bold">3. Staff Tasks</CardTitle>
                  <CardDescription className="text-xs">
                    Assigned work orders sorted by due date, one-tap progress updates, and completion photos.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs">
                    <Link href="/staff/tasks">
                      <span>Open Work Orders</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Screen 4: Admin Triage */}
              <Card className="flex flex-col justify-between transition-shadow hover:shadow-lg border-border">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 mb-2">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg font-bold">4. Admin Triage</CardTitle>
                  <CardDescription className="text-xs">
                    Review incoming tickets, assign staff, verify/reject issues, and monitor SLA health.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-1.5">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs">
                    <Link href="/admin">
                      <span>Access Dashboard</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <div className="flex gap-1.5">
                    <Button asChild variant="outline" size="sm" className="flex-1 text-[11px] h-7">
                      <Link href="/admin/analytics">Analytics</Link>
                    </Button>
                    <Button asChild variant="outline" size="sm" className="flex-1 text-[11px] h-7">
                      <Link href="/admin/settings">Settings</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Platform Key Highlights */}
        <section className="border-t border-border bg-muted/30 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Mobile-First (360px+)</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Designed specifically for phone browsers with 44px tap targets, offline-friendly photo picking, and smooth keyboard navigation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Transparent SLAs</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Automated SLA calculation based on issue priority (Critical: 24h, High: 3 days, Normal: 5 days) with overdue tracking.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Strict Status Transitions</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Every state transition generates an audit log and status history entry, preventing orphan or unverified repairs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-6 text-center text-xs text-muted-foreground">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
