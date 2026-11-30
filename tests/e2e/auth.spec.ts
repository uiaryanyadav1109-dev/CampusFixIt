import { test, expect } from "@playwright/test"

test.describe("Authentication Pages & Protected Routes E2E", () => {
  test("renders login, signup, forgot-password, verify-email, and reset-password pages cleanly", async ({ page }) => {
    await page.goto("/login")
    await expect(page.getByRole("heading", { name: /sign in to campusfixit/i })).toBeVisible()
    await expect(page.getByLabel(/institutional email or campus id/i)).toBeVisible()

    await page.getByRole("link", { name: /create an account/i }).click()
    await expect(page).toHaveURL(/\/signup/)
    await expect(page.getByRole("heading", { name: /create your campusfixit account/i })).toBeVisible()

    await page.goto("/forgot-password")
    await expect(page.getByRole("heading", { name: /reset your password/i })).toBeVisible()

    await page.goto("/verify-email")
    await expect(page.getByRole("heading", { name: /email verification/i })).toBeVisible()

    await page.goto("/reset-password")
    await expect(page.getByText(/invalid reset link/i)).toBeVisible()
  })

  test("redirects unauthenticated access to protected routes to /login with callbackUrl", async ({ page }) => {
    await page.goto("/dashboard")
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/)

    await page.goto("/settings")
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fsettings/)

    await page.goto("/admin")
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin/)
  })

  test("displays mobile-friendly layout at 360px width without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto("/login")
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible()

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth
    })
    expect(hasOverflow).toBe(false)
  })
})
