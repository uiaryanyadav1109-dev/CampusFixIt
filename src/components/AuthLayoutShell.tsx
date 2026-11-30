import Link from "next/link"
import Image from "next/image"
import { Wrench, ArrowLeft, ShieldCheck, Clock, CheckCircle2 } from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"

interface AuthLayoutShellProps {
  title: string
  subtitle: string
  children: React.ReactNode
}

export function AuthLayoutShell({ title, subtitle, children }: AuthLayoutShellProps) {
  return (
    <div className="min-h-screen bg-background flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Column: Institutional Branding & Real Campus Photography (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between border-r border-border bg-card p-10 overflow-hidden">
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 font-bold tracking-tight text-foreground">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Wrench className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-base font-bold leading-none block">CampusFixIt</span>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Campus Operations
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 my-auto space-y-6 max-w-lg">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border shadow-md">
            <Image
              src="/images/campus/hero-campus.webp"
              alt="Campus academic buildings and walkway"
              fill
              priority
              sizes="(max-width: 1280px) 40vw, 600px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
          </div>

          <div className="space-y-2">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Structured campus maintenance, from report to repair.
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Submit property damage reports with exact room locations and photos, monitor status transitions, and collaborate across campus departments.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>Role-based access control and private photo storage</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-primary shrink-0" />
              <span>Real-time ticket timeline and SLA tracking</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
              <span>Verified AFTER repair evidence before closure</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-muted-foreground border-t border-border pt-5">
          <span>&copy; 2026 CampusFixIt</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-foreground transition-colors">
              Help
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Column: Focused Authentication Form */}
      <main className="flex-1 lg:col-span-7 xl:col-span-6 flex flex-col justify-between p-4 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors min-h-[36px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="lg:hidden inline-flex items-center gap-2 font-bold text-sm text-foreground mr-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Wrench className="h-3.5 w-3.5" />
              </span>
              <span>CampusFixIt</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto w-full max-w-md py-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {children}
        </div>

        <div className="lg:hidden flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground border-t border-border pt-4">
          <Link href="/privacy" className="hover:text-foreground">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms of Use
          </Link>
          <Link href="/contact" className="hover:text-foreground">
            Help & Support
          </Link>
        </div>
        <div className="hidden lg:block" />
      </main>
    </div>
  )
}
