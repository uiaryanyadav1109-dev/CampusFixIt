import Link from "next/link"
import { ArrowLeft, Accessibility, Keyboard, Eye, Smartphone } from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function AccessibilityPage() {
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
          title="Accessibility"
          description="How CampusFixIt supports keyboard navigation, screen readers, mobile usability, and motion preferences."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <Keyboard className="h-5 w-5 text-primary mb-1" />
              <CardTitle className="text-base">Keyboard & Shortcut Support</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Interactive controls, navigation menus, dialogs, and the Command Palette (Ctrl/Cmd + K) support full keyboard operation and visible focus rings.
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <Eye className="h-5 w-5 text-primary mb-1" />
              <CardTitle className="text-base">Contrast & Theme Preferences</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Both Light and Dark themes are designed for readable text contrast. Status indicators combine color with clear text labels and icons.
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <Smartphone className="h-5 w-5 text-primary mb-1" />
              <CardTitle className="text-base">Mobile & Touch Targets</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Pages are responsive down to 320px width without horizontal overflow, and primary mobile controls target at least 44×44px touch areas.
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <Accessibility className="h-5 w-5 text-primary mb-1" />
              <CardTitle className="text-base">Reduced Motion</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              CampusFixIt respects the operating system <code className="font-mono">prefers-reduced-motion</code> setting and provides an in-app reduced motion toggle in Settings.
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
