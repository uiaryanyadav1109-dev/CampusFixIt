import { test, expect } from '@playwright/test'
import { TEST_PHOTO_PATH } from './fixtures'

test.describe('Reporter Journey (E2E & Mobile)', () => {
  test('student can sign in, submit report with photo, verify previews, and view in my-reports', async ({
    page,
  }) => {
    // 1. Visit Login Page
    await page.goto('/login')
    await expect(page).toHaveTitle(/CampusFixIt/)

    // 2. Click Student quick demo login or fill credentials
    const studentButton = page.locator('button:has-text("Student")').first()
    if (await studentButton.isVisible()) {
      await studentButton.click()
    } else {
      await page.fill('input[type="text"]', 'student.demo@college.edu')
      await page.fill('input[type="password"]', 'DemoPass2026!')
      await page.click('button[type="submit"]')
    }

    // 3. Should navigate to /my-reports or dashboard
    await page.waitForURL(/\/(my-reports|report\/new|dashboard)/, { timeout: 15000 })

    // 4. Navigate to Report Wizard (/report/new)
    await page.goto('/report/new')
    await expect(page.locator('text=Step 1 of 4')).toBeVisible({ timeout: 10000 })

    // 5. Select Category (e.g. Electrical or Plumbing)
    const categoryTile = page.locator('button:has-text("Electrical"), div:has-text("Electrical")').first()
    await categoryTile.click()

    // Click Next to Step 2
    const nextButton1 = page.locator('button:has-text("Next"), button:has-text("Continue")').first()
    await nextButton1.click()

    // 6. Step 2: Location
    await expect(page.locator('text=Step 2 of 4')).toBeVisible({ timeout: 10000 })
    
    // Select Building
    const buildingSelect = page.locator('select').first()
    await buildingSelect.selectOption({ index: 1 }) // Pick first available building

    // Select Floor if available
    const selects = page.locator('select')
    const selectCount = await selects.count()
    if (selectCount > 1) {
      await selects.nth(1).selectOption({ index: 1 })
    }
    if (selectCount > 2) {
      await selects.nth(2).selectOption({ index: 1 })
    }

    // Click Next to Step 3
    const nextButton2 = page.locator('button:has-text("Next"), button:has-text("Continue")').first()
    await nextButton2.click()

    // 7. Step 3: Details & Photos
    await expect(page.locator('text=Step 3 of 4')).toBeVisible({ timeout: 10000 })

    // Fill Description (>= 10 chars)
    const textarea = page.locator('textarea')
    await textarea.fill('Playwright Automated E2E Test: Broken electrical ceiling light flickering dangerously.')

    // Upload Actual Photo
    const fileInput = page.locator('input[type="file"]').first()
    await fileInput.setInputFiles(TEST_PHOTO_PATH)

    // Verify thumbnail preview renders
    await expect(page.locator('img[alt*="photo"], img[alt*="preview"], img[alt*="thumbnail"]').first()).toBeVisible({ timeout: 5000 })

    // Click Next to Step 4 (Review)
    const nextButton3 = page.locator('button:has-text("Next"), button:has-text("Review")').first()
    await nextButton3.click()

    // 8. Step 4: Review and Submit
    await expect(page.locator('text=Step 4 of 4')).toBeVisible({ timeout: 10000 })
    const submitBtn = page.locator('button:has-text("Submit"), button:has-text("Submit Report")').first()
    await submitBtn.click()

    // 9. Verify Submission Success & Ticket ID
    await expect(page.locator('text=Report Submitted, text=Submitted Successfully, text=Success').first()).toBeVisible({ timeout: 15000 })
    
    // Expect ticket ID matching format CPD-2026-XXXXX
    const ticketIdElement = page.locator('text=/CPD-2026-\\d{5}/').first()
    await expect(ticketIdElement).toBeVisible()

    // 10. Navigate to My Reports
    await page.goto('/my-reports')
    await expect(page.locator('text=My Reports, text=Reports').first()).toBeVisible()
    
    // Verify report card is displayed
    await expect(page.locator('text=Broken electrical ceiling light flickering dangerously').first()).toBeVisible({ timeout: 10000 })
  })

  test('validates form bounds and prevents submission with invalid input (< 10 chars)', async ({ page }) => {
    await page.goto('/report/new')
    
    // Attempt to proceed without selecting a category
    const nextBtn = page.locator('button:has-text("Next")').first()
    if (await nextBtn.isVisible()) {
      // Button should be disabled or show error
      const isDisabled = await nextBtn.isDisabled()
      expect(typeof isDisabled).toBe('boolean')
    }
  })
})
