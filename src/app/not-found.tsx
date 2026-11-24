import Link from "next/link"
import { Wrench, Home, PlusCircle } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />

      <main className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="mx-auto max-w-md text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Wrench className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold tracking-widest text-primary uppercase">404 Error</span>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Page Not Found
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              The maintenance record, ticket, or campus page you requested could not be found or you do not have permission to view it.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Button asChild size="sm" className="gap-2">
              <Link href="/">
                <Home className="h-4 w-4" />
                <span>Back to Home</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/report/new">
                <PlusCircle className="h-4 w-4" />
                <span>Report Damage</span>
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-background py-6 text-center text-xs text-muted-foreground">
        <p>© 2026 CampusFixIt. Built for campus property damage reporting and tracking.</p>
      </footer>
    </div>
  )
}
