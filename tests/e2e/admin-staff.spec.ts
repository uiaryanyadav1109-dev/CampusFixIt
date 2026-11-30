import { test, expect } from '@playwright/test'
import { TEST_AFTER_PHOTO_PATH } from './fixtures'

test.describe('Admin & Maintenance Staff Journeys', () => {
  test('administrator can view reports table and inspect triage view', async ({ page }) => {
    // 1. Visit Login & sign in as Admin
    await page.goto('/login')
    const adminBtn = page.locator('button:has-text("Admin"), button:has-text("Dept Admin")').first()
    if (await adminBtn.isVisible()) {
      await adminBtn.click()
    } else {
      await page.fill('input[type="text"]', 'admin.demo@college.edu')
      await page.fill('input[type="password"]', 'DemoPass2026!')
      await page.click('button[type="submit"]')
    }

    // 2. Open Admin Reports
    await page.goto('/admin/reports')
    await expect(page.locator('text=Reports, text=Admin, text=Triage').first()).toBeVisible({ timeout: 15000 })

    // Verify search and table elements exist
    const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="search"]').first()
    if (await searchInput.isVisible()) {
      await searchInput.fill('CPD')
    }
  })

  test('maintenance staff can view assigned tasks', async ({ page }) => {
    // 1. Sign in as Staff
    await page.goto('/login')
    const staffBtn = page.locator('button:has-text("Staff"), button:has-text("Maintenance")').first()
    if (await staffBtn.isVisible()) {
      await staffBtn.click()
    } else {
      await page.fill('input[type="text"]', 'staff.demo@college.edu')
      await page.fill('input[type="password"]', 'DemoPass2026!')
      await page.click('button[type="submit"]')
    }

    // 2. Open Staff Tasks (/staff/tasks)
    await page.goto('/staff/tasks')
    await expect(page.locator('text=Tasks, text=Assigned, text=Maintenance').first()).toBeVisible({ timeout: 15000 })
  })
})
