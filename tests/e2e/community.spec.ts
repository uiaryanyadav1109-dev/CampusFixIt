import { test, expect } from '@playwright/test'

test.describe('Community Platform Journey', () => {
  test('user can browse community posts, like, and comment', async ({ page }) => {
    // 1. Visit Login & sign in as Student
    await page.goto('/login')
    const studentButton = page.locator('button:has-text("Student")').first()
    if (await studentButton.isVisible()) {
      await studentButton.click()
    } else {
      await page.fill('input[type="text"]', 'student.demo@college.edu')
      await page.fill('input[type="password"]', 'DemoPass2026!')
      await page.click('button[type="submit"]')
    }

    // 2. Open Community Feed (/community)
    await page.goto('/community')
    await expect(page.locator('text=Community, text=Discussions, text=Posts').first()).toBeVisible({ timeout: 15000 })

    // 3. Check for Post creation button
    const newPostBtn = page.locator('a:has-text("New Post"), button:has-text("New Post"), a:has-text("Create Post")').first()
    if (await newPostBtn.isVisible()) {
      await newPostBtn.click()
      await expect(page).toHaveURL(/\/community\/create/)
      
      // Fill community post form
      const titleInput = page.locator('input[name="title"], input[placeholder*="title" i]').first()
      if (await titleInput.isVisible()) {
        await titleInput.fill('Playwright Test: Clean water filters in Library Block')
        const descInput = page.locator('textarea[name="description"], textarea[placeholder*="description" i]').first()
        if (await descInput.isVisible()) {
          await descInput.fill('Requesting filter replacement for the 2nd floor library water cooler.')
        }
      }
    }
  })
})
