import Link from "next/link"
import { Wrench } from "lucide-react"
import { PUBLIC_FOOTER_SECTIONS } from "@/lib/navigation"

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card text-card-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5 font-bold tracking-tight text-foreground">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Wrench className="h-4 w-4" />
              </div>
              <span className="text-base font-bold">CampusFixIt</span>
            </Link>
            <p className="text-xs leading-relaxed text-muted-foreground max-w-xs">
              Campus property damage reporting, maintenance dispatch, and transparent resolution tracking for students, faculty, and facilities teams.
            </p>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">Platform</h3>
            <ul className="mt-3 space-y-2.5">
              {PUBLIC_FOOTER_SECTIONS.platform.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support & Help */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">Resources</h3>
            <ul className="mt-3 space-y-2.5">
              {PUBLIC_FOOTER_SECTIONS.support.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Policies */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">Policies</h3>
            <ul className="mt-3 space-y-2.5">
              {PUBLIC_FOOTER_SECTIONS.legal.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center text-xs text-muted-foreground">
          <p>&copy; 2026 CampusFixIt. Institutional Campus Operations Platform.</p>
          <p>Built for transparent, accountable campus maintenance.</p>
        </div>
      </div>
    </footer>
  )
}
