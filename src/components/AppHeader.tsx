"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Wrench, Menu, X, PlusCircle, ListTodo, Shield, FileText, BarChart3, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/ThemeToggle"
import { cn } from "@/lib/utils"

const NAV_LINKS = [
  { href: "/report/new", label: "Report Damage", icon: PlusCircle },
  { href: "/my-reports", label: "My Reports", icon: FileText },
  { href: "/staff/tasks", label: "Staff Tasks", icon: ListTodo },
  { href: "/admin", label: "Admin Triage", icon: Shield },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
]

function DesktopNav() {
  const pathname = usePathname()
  return (
    <nav className="hidden md:flex md:items-center md:gap-1" aria-label="Main Navigation">
      {NAV_LINKS.map((link) => {
        const Icon = link.icon
        const isActive = pathname === link.href || pathname?.startsWith(link.href + "/")
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-accent text-accent-foreground font-semibold"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="h-4 w-4" />
            <span>{link.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function MobileNav({ onClose }: { onClose: () => void }) {
  const pathname = usePathname()
  return (
    <nav className="flex flex-col gap-1.5" aria-label="Mobile Navigation">
      {NAV_LINKS.map((link) => {
        const Icon = link.icon
        const isActive = pathname === link.href || pathname?.startsWith(link.href + "/")
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-accent text-accent-foreground font-semibold"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="h-4 w-4" />
            <span>{link.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export function AppHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-lg tracking-tight">CampusFixIt</span>
        </Link>

        {/* Desktop Nav */}
        <React.Suspense fallback={<div className="hidden md:flex h-8 w-64" />}>
          <DesktopNav />
        </React.Suspense>

        {/* Right side items */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-background p-4 md:hidden">
          <React.Suspense fallback={<div className="h-32" />}>
            <MobileNav onClose={() => setMobileMenuOpen(false)} />
          </React.Suspense>
        </div>
      )}
    </header>
  )
}
