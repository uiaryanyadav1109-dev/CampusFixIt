import Link from "next/link"
import Image from "next/image"
import { 
  PlusCircle, 
  FileText, 
  ListTodo, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  Sparkles,
  Smartphone,
  MapPin,
  Building2
} from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col selection:bg-primary/20 selection:text-primary">
      <AppHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(38,115,77,0.12),rgba(247,248,244,0))] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(112,181,139,0.15),rgba(17,24,19,0))] py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary mb-6 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Campus Property Damage Reporting & Tracking</span>
            </div>

            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Report campus damage in <br className="hidden sm:inline" />
              <span className="text-primary">under 60 seconds</span>.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
              Broken benches, leaking washroom taps, faulty lab equipment, or flickering lights?
              Submit a report from your phone and track repairs from submission to resolution.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto gap-2 px-6 shadow-xs font-semibold">
                <Link href="/report/new">
                  <PlusCircle className="h-5 w-5" />
                  <span>Report Damage Now</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto gap-2 shadow-2xs">
                <Link href="/my-reports">
                  <FileText className="h-5 w-5" />
                  <span>Track My Reports</span>
                </Link>
              </Button>
            </div>

            {/* Authentic Campus Hero Photography */}
            <div className="relative mx-auto mt-12 max-w-4xl overflow-hidden rounded-2xl border border-border shadow-elevated">
              <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full bg-muted">
                <Image
                  src="/images/campus/hero-campus.webp"
                  alt="University academic buildings and campus quad"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 flex items-center justify-between text-xs font-semibold text-foreground">
                  <div className="flex items-center gap-2 rounded-lg bg-background/90 px-3 py-1.5 backdrop-blur-md border border-border/80 shadow-xs">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Central Campus Facilities & Infrastructure</span>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 rounded-lg bg-background/90 px-3 py-1.5 backdrop-blur-md border border-border/80 text-muted-foreground shadow-xs">
                    <Building2 className="h-4 w-4 text-emerald-600" />
                    <span>Active Real-Time Monitoring</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Workflows Quick Access Grid */}
        <section className="py-14 sm:py-20 border-b border-border bg-background">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Explore Core Campus Workflows
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Tailored interfaces designed for students, faculty, maintenance teams, and facility administrators.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {/* Screen 1: Submit */}
              <Card className="flex flex-col justify-between group interactive-hover border-border bg-card">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#26734D]/10 text-[#26734D] dark:bg-[#70B58B]/15 dark:text-[#70B58B] mb-3 shadow-2xs">
                    <PlusCircle className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-bold">1. Submit Damage</CardTitle>
                  <CardDescription className="text-xs">
                    4-step mobile wizard: category tiles, cascading location, photos & urgency.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs group-hover:border-primary/40">
                    <Link href="/report/new">
                      <span>Launch Wizard</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Screen 2: Track */}
              <Card className="flex flex-col justify-between group interactive-hover border-border bg-card">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5685A5]/10 text-[#5685A5] dark:bg-[#85B7D6]/15 dark:text-[#85B7D6] mb-3 shadow-2xs">
                    <FileText className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-bold">2. Track Reports</CardTitle>
                  <CardDescription className="text-xs">
                    View submitted tickets, audit timelines, inspect photos, and participate in discussion.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs group-hover:border-primary/40">
                    <Link href="/my-reports">
                      <span>View My Reports</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Screen 3: Staff Tasks */}
              <Card className="flex flex-col justify-between group interactive-hover border-border bg-card">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 mb-3 shadow-2xs">
                    <ListTodo className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-bold">3. Staff Tasks</CardTitle>
                  <CardDescription className="text-xs">
                    Assigned work orders sorted by due date, one-tap progress updates, and completion photos.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs group-hover:border-primary/40">
                    <Link href="/staff/tasks">
                      <span>Open Work Orders</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Screen 4: Admin Triage */}
              <Card className="flex flex-col justify-between group interactive-hover border-border bg-card">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 mb-3 shadow-2xs">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-bold">4. Admin Triage</CardTitle>
                  <CardDescription className="text-xs">
                    Review incoming tickets, assign staff, verify/reject issues, and monitor SLA health.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-1.5">
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between text-xs group-hover:border-primary/40">
                    <Link href="/admin">
                      <span>Access Dashboard</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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

        {/* Monitored Campus Facilities Showcase */}
        <section className="border-b border-border bg-muted/30 py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Monitored Campus Environments
              </h2>
              <p className="mt-2 text-sm text-muted-foreground max-w-2xl mx-auto">
                Real-time tracking of damage and rapid maintenance dispatch across all academic, residential, and common spaces.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {/* Facility 1: Lecture Halls & Labs */}
              <div className="group overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-300 hover:shadow-card-hover">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                  <Image
                    src="/images/campus/classroom.webp"
                    alt="University lecture hall and classroom seating"
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 rounded-md bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                    Academic Blocks & Labs
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="font-heading text-base font-bold text-foreground">Lecture Halls, Labs & Classrooms</h3>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    Automated priority dispatch for faulty projectors, broken benches, lab gas lines, air conditioning, and electrical sockets.
                  </p>
                </div>
              </div>

              {/* Facility 2: Corridors & Hostels */}
              <div className="group overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-300 hover:shadow-card-hover">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                  <Image
                    src="/images/campus/corridor.webp"
                    alt="Campus corridor, lockers, and residential hallway"
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 rounded-md bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                    Hostels & Corridors
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="font-heading text-base font-bold text-foreground">Hostel Quads & Common Corridors</h3>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    Rapid reporting for washroom leaks, hallway lighting, water dispensers, cracked tiles, and sanitation issues.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Key Highlights */}
        <section className="bg-background py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border/60 bg-card shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-semibold text-foreground">Mobile-First (360px+)</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Designed specifically for phone browsers with 44px tap targets, offline-friendly photo picking, and smooth keyboard navigation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border/60 bg-card shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-semibold text-foreground">Transparent SLAs</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Automated SLA calculation based on issue priority (Critical: 24h, High: 3 days, Normal: 5 days) with overdue tracking.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border/60 bg-card shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-semibold text-foreground">Strict Status Transitions</h3>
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
      <footer className="border-t border-border bg-card py-6 text-center text-xs text-muted-foreground">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
