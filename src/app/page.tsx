import Link from "next/link"
import Image from "next/image"
import {
  PlusCircle,
  Camera,
  MapPin,
  Clock,
  Wrench,
  ShieldCheck,
  MessageSquareShare,
  Bell,
  BarChart3,
  Users,
  ArrowRight,
  CheckCircle2,
  FileText,
  ListTodo,
  Building2,
  AlertTriangle,
  GraduationCap,
  Briefcase,
  HardHat,
  Shield,
} from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

const FEATURES_OVERVIEW = [
  {
    title: "Easy Issue Reporting",
    description: "Guided multi-step wizard captures category, location, and details in under a minute.",
    href: "/features#reporting",
    icon: PlusCircle,
  },
  {
    title: "Photo Evidence",
    description: "Upload before and after photos via private, time-limited signed storage URLs.",
    href: "/features#reporting",
    icon: Camera,
  },
  {
    title: "Location-Based Reporting",
    description: "Cascading campus building, floor, and room selection routes issues accurately.",
    href: "/features#reporting",
    icon: MapPin,
  },
  {
    title: "Real-Time Status Tracking",
    description: "Follow every ticket from submission through verification, repair, and closure.",
    href: "/features#tracking",
    icon: Clock,
  },
  {
    title: "Maintenance Assignment",
    description: "Administrators assign verified tickets directly to department technicians.",
    href: "/features#maintenance",
    icon: Wrench,
  },
  {
    title: "SLA Monitoring",
    description: "Priority-based service targets highlight overdue repairs before they escalate.",
    href: "/features#administration",
    icon: ShieldCheck,
  },
  {
    title: "Community Discussion",
    description: "Discuss campus infrastructure observations, comment, like, and escalate to tickets.",
    href: "/features#community",
    icon: MessageSquareShare,
  },
  {
    title: "Workflow Notifications",
    description: "Stay informed on status updates, assignments, and resolution notes.",
    href: "/features#tracking",
    icon: Bell,
  },
  {
    title: "Department Analytics",
    description: "Track ticket volume, resolution times, SLA compliance, and location hotspots.",
    href: "/features#administration",
    icon: BarChart3,
  },
  {
    title: "Role-Based Dashboards",
    description: "Dedicated workspaces tailored for Reporters, Staff, Admins, and Super Admins.",
    href: "/features#accessibility",
    icon: Users,
  },
]

const WORKFLOW_STEPS = [
  { step: "1", label: "Report", detail: "Reporter submits issue with location & photo" },
  { step: "2", label: "Verification", detail: "Admin reviews and verifies validity" },
  { step: "3", label: "Assignment", detail: "Assigned to department maintenance staff" },
  { step: "4", label: "Maintenance", detail: "Technician starts work & logs progress" },
  { step: "5", label: "Resolution", detail: "AFTER photo & repair notes recorded" },
  { step: "6", label: "Closure", detail: "Confirmed or auto-closed after 48 hours" },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col selection:bg-primary/20 selection:text-primary">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(38,115,77,0.12),rgba(247,248,244,0))] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(112,181,139,0.15),rgba(17,24,19,0))] py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary mb-6">
              <Building2 className="h-3.5 w-3.5" />
              <span>Campus Property Damage Reporting & Maintenance Tracking</span>
            </div>

            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Report campus damage in{" "}
              <span className="text-primary">under 60 seconds</span>.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
              Broken benches, leaking taps, faulty lights, or damaged lab equipment—CampusFixIt connects students, faculty, maintenance teams, and administrators in one transparent workflow.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto gap-2 px-6 shadow-xs font-semibold min-h-[44px]">
                <Link href="/report/new">
                  <PlusCircle className="h-5 w-5" />
                  <span>Report an Issue</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto gap-2 min-h-[44px]">
                <Link href="/features">
                  <span>Explore Features</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Real Campus Photography */}
            <div className="relative mx-auto mt-12 max-w-5xl overflow-hidden rounded-2xl border border-border shadow-elevated">
              <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full bg-muted">
                <Image
                  src="/images/campus/hero-campus.webp"
                  alt="University academic buildings and campus quad"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-foreground">
                  <div className="flex items-center gap-2 rounded-lg bg-background/90 px-3 py-1.5 backdrop-blur-md border border-border/80 shadow-xs">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Building, Floor & Room-Level Precision</span>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 rounded-lg bg-background/90 px-3 py-1.5 backdrop-blur-md border border-border/80 text-muted-foreground shadow-xs">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <span>Verified Audit Trail & Photo Evidence</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem & Solution Section */}
        <section className="py-16 border-b border-border bg-card/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Why campus maintenance needs a structured system
              </h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Informal emails and paper logs leave students wondering if anyone saw their report and leave maintenance teams without clear locations or photos.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600 mb-2" />
                  <CardTitle className="text-base">Faster Reporting</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground leading-relaxed">
                  Replace scattered emails with a mobile-first wizard that captures exact room locations, categories, and damage photos in seconds.
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <FileText className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Clear Ticket Tracking</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground leading-relaxed">
                  Every submission receives a unique ticket ID (e.g. <code className="font-mono">CPD-2026-00001</code>) and a live status timeline.
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <ListTodo className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Department Routing</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground leading-relaxed">
                  Categories route reports to the responsible department so administrators can verify, prioritize, and assign technicians cleanly.
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CheckCircle2 className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Accountable Resolution</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground leading-relaxed">
                  Staff upload mandatory AFTER repair photos and work notes, building institutional transparency and an immutable audit log.
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features Overview */}
        <section className="py-16 border-b border-border bg-background">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Built for the entire maintenance lifecycle
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Explore the capabilities included in CampusFixIt today.
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="self-start sm:self-auto gap-1.5">
                <Link href="/features">
                  <span>View all features</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {FEATURES_OVERVIEW.map((feature) => {
                const Icon = feature.icon
                return (
                  <Link
                    key={feature.title}
                    href={feature.href}
                    className="group rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                      <span>Learn more</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* How It Works Preview */}
        <section className="py-16 border-b border-border bg-card/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                How a ticket moves from report to closure
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Every status transition is validated on the server and recorded in StatusHistory.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold mb-2.5">
                      {item.step}
                    </span>
                    <h3 className="text-sm font-bold text-foreground">{item.label}</h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 text-center">
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <Link href="/how-it-works">
                  <span>See detailed role journeys</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Role-Based Benefits */}
        <section className="py-16 border-b border-border bg-background">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Designed for every campus role
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Role-scoped access ensures each person sees the tools and data relevant to their responsibilities.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border bg-card">
                <CardHeader>
                  <GraduationCap className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Students</CardTitle>
                  <CardDescription className="text-xs">
                    Report dorm, classroom, or campus issues from any phone browser in under a minute and track progress.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader>
                  <Briefcase className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Faculty</CardTitle>
                  <CardDescription className="text-xs">
                    Flag broken lab instruments, projectors, or lecture hall fixtures and receive updates when repairs finish.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader>
                  <HardHat className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Maintenance Staff</CardTitle>
                  <CardDescription className="text-xs">
                    View assigned tasks with exact room details, SLA deadlines, BEFORE photos, and upload AFTER proof.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader>
                  <Shield className="h-5 w-5 text-primary mb-2" />
                  <CardTitle className="text-base">Administrators</CardTitle>
                  <CardDescription className="text-xs">
                    Verify incoming reports, assign technicians, monitor department SLAs, and review resolution analytics.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-16 bg-primary/5">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Ready to report or manage campus issues?
            </h2>
            <p className="mt-3 text-sm text-muted-foreground max-w-xl mx-auto">
              Sign in with your institutional account or create a reporter account to submit your first ticket.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" className="w-full sm:w-auto min-h-[44px] px-6 font-semibold">
                <Link href="/login?mode=register">Get Started</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto min-h-[44px] px-6">
                <Link href="/login">Sign In</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
