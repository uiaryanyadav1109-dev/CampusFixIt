import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Role Security & Unauthenticated Route Protection', () => {
  test('unauthenticated user visiting /admin/reports is redirected to /login', async ({ page }) => {
    // Clear cookies/context
    await page.context().clearCookies()

    // Direct navigation to admin route
    await page.goto('/admin/reports')

    // Must be redirected to /login with callbackUrl
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user visiting /staff/tasks is redirected to /login', async ({ page }) => {
    await page.context().clearCookies()
    await page.goto('/staff/tasks')
    await expect(page).toHaveURL(/\/login/)
  })

  test('student visiting /admin/reports is blocked or redirected', async ({ page }) => {
    // Sign in as student
    await page.goto('/login')
    const studentBtn = page.locator('button:has-text("Student")').first()
    if (await studentBtn.isVisible()) {
      await studentBtn.click()
    } else {
      await page.fill('input[type="text"]', 'student.demo@college.edu')
      await page.fill('input[type="password"]', 'DemoPass2026!')
      await page.click('button[type="submit"]')
    }

    // Attempt to access restricted admin route
    await page.goto('/admin/reports')
    
    // Should be redirected away, show 403/404, or return to unprivileged view
    const isForbiddenOrNotFound = 
      page.url().includes('/login') || 
      page.url().includes('/my-reports') ||
      (await page.locator('text=403, text=404, text=Forbidden, text=Not Authorized').count()) > 0

    expect(isForbiddenOrNotFound).toBe(true)
  })
})

test.describe('Axe Automated Accessibility Audit', () => {
  test('login page has no critical accessibility violations', async ({ page }) => {
    await page.goto('/login')
    await page.waitForLoadState('domcontentloaded')

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const criticalViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'critical'
    )
    expect(criticalViolations).toEqual([])
  })

  test('report form has accessible form labels and controls', async ({ page }) => {
    await page.goto('/report/new')
    await page.waitForLoadState('domcontentloaded')

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const criticalViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'critical'
    )
    expect(criticalViolations).toEqual([])
  })
})
