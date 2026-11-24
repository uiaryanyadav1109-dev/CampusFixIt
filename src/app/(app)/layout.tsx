import * as React from "react"
import { AppShell } from "@/components/AppShell"

export const dynamic = "force-dynamic"

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <React.Suspense fallback={<div className="flex min-h-screen bg-background items-center justify-center" />}>
      <AppShell>{children}</AppShell>
    </React.Suspense>
  )
}
