import * as React from "react"
import { getConfiguredOAuthProviders } from "@/lib/auth"
import { env } from "@/lib/env"
import { LoginClient } from "./LoginClient"

export default function LoginPage() {
  const oauthProviders = getConfiguredOAuthProviders()
  const demoModeEnabled = env.DEMO_MODE && env.NODE_ENV !== "production"

  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginClient oauthProviders={oauthProviders} demoModeEnabled={demoModeEnabled} />
    </React.Suspense>
  )
}
