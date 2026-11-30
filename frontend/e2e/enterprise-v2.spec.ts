import { test, expect, type Page } from '@playwright/test'

async function seedAuthenticatedSession(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-test-token',
        user: {
          id: 1,
          name: 'مدیر ارشد تست',
          email: 'owner@voicereach.local',
          phone: '09121234567',
          roles: ['owner'],
          permissions: ['*'],
          branch: { id: 1, name: 'شعبه مرکزی' },
        },
      })
    )
  })

  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url()
    if (url.includes('/contacts')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          total: 2,
          data: [
            {
              id: 1,
              first_name: 'علی',
              last_name: 'رضایی',
              phone_primary: '09121112233',
              national_id: '0012345678',
              status: 'vip',
              total_debt: 1500000,
              branch: { id: 1, name: 'شعبه مرکزی' },
            },
          ],
        }),
      })
    }
    if (url.includes('/branches')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ branches: [{ id: 1, name: 'شعبه مرکزی' }] }),
      })
    }
    if (url.includes('/calls/active')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ active_calls: [] }),
      })
    }
    if (url.includes('/appointments')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [] }),
      })
    }
    if (url.includes('/profile/sessions')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              id: 10,
              name: 'Chrome Desktop',
              is_current: true,
              last_used_at: new Date().toISOString(),
            },
          ],
        }),
      })
    }
    if (url.includes('/profile')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            id: 1,
            name: 'مدیر ارشد تست',
            email: 'owner@voicereach.local',
            phone: '09121234567',
            voip_extension: '101',
            presence_status: 'available',
            roles: ['owner'],
            two_factor_enabled: false,
          },
        }),
      })
    }
    if (url.includes('/users')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          total: 1,
          current_page: 1,
          last_page: 1,
          data: [
            {
              id: 1,
              name: 'مدیر ارشد تست',
              email: 'owner@voicereach.local',
              phone: '09121234567',
              status: 'active',
              // Simulate Spatie Eloquent Role object to prevent regression of React child crash
              roles: [{ id: 1, name: 'owner', guard_name: 'sanctum' }],
              branch: { id: 1, name: 'شعبه مرکزی' },
            },
          ],
        }),
      })
    }
    if (url.includes('/reports/dashboard')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          kpis: { answer_rate: 96, missed_calls: 2, online_agents: 5 },
        }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: {} }),
    })
  })
}

test.describe('VoiceReach OS Enterprise v2.0 E2E', () => {
  test('1. Commercial Landing Page loads with Dark/Light Mode toggle and ROI calculator', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /دیگر هیچ تماس و مشتری را/ })).toBeVisible()
    await expect(page.getByText('ماشین‌حساب بازگشت سرمایه (ROI)')).toBeVisible()

    // Toggle Dark Mode and verify `<html class="dark">`
    const html = page.locator('html')
    const themeBtn = page.getByRole('button', { name: 'تغییر حالت شب و روز' })
    await themeBtn.click()
    await expect(html).toHaveClass(/dark/)
  })

  test('2. Customer Self-Service Portal OTP page renders cleanly', async ({ page }) => {
    await page.goto('/portal')
    await expect(page.getByRole('heading', { name: 'پورتال هوشمند مشتریان' })).toBeVisible()
    await expect(page.getByRole('button', { name: /دریافت کد ورود یکبارمصرف/ })).toBeVisible()
  })

  test('3. Dashboard renders Executive Jalali Calendar & SIP Softphone DTMF keypad', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/dashboard')

    await expect(page.getByText('تقویم اجرایی شمسی')).toBeVisible()
    await expect(page.getByLabel('انتخاب ماه شمسی')).toBeVisible()
    await expect(page.getByLabel('انتخاب سال شمسی')).toBeVisible()

    // Open global SIP Softphone Keypad from Header
    await page.getByLabel('باز کردن کیپد تلفن').click()
    const softphone = page.getByRole('dialog', { name: 'تلفن نرم‌افزاری SIP' })
    await expect(softphone).toBeVisible()

    // Dial digits on the real 12-key keypad
    await softphone.getByRole('button', { name: /^0/ }).click()
    await softphone.getByRole('button', { name: /^9/ }).click()
    await softphone.getByRole('button', { name: /^1/ }).click()
    await expect(softphone.getByPlaceholder('شماره را وارد کنید...')).toHaveValue('091')
  })

  test('4. Contacts CRM renders cleanly with zero invalid table DOM and VibeFarsi modal', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/contacts')

    await expect(page.getByText('علی رضایی').locator('visible=true')).toBeVisible()

    // Verify zero illegal <tbody> > <div> nesting
    const illegalDivsInTbody = await page.locator('tbody > div').count()
    expect(illegalDivsInTbody).toBe(0)

    // Open Add New Contact responsive overlay
    await page.getByRole('button', { name: /مخاطب جدید|افزودن مشتری|افزودن مخاطب/ }).click()
    await expect(page.getByText('ثبت مشتری / مخاطب جدید')).toBeVisible()
  })

  test('5. User Profile page tabs (Info, Security, Sessions, Preferences) work', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/profile')

    await expect(page.getByRole('heading', { name: 'مدیر ارشد تست' })).toBeVisible()
    await page.getByRole('button', { name: /نشست‌های فعال/ }).click()
    await expect(page.getByText('Chrome Desktop')).toBeVisible()

    await page.getByRole('button', { name: /شخصی‌سازی ظاهر و رنگ‌بندی/ }).click()
    await expect(page.getByText('پالت رنگ اصلی سیستم')).toBeVisible()
  })

  test('6. TV Wallboard cockpit renders live SLA metrics', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/wallboard')

    await expect(page.getByRole('heading', { name: /مانیتور دیواری زنده مرکز تماس/ })).toBeVisible()
    await expect(page.getByText('نرخ پاسخگویی SLA')).toBeVisible()
  })

  test('7. Users & RBAC page renders Spatie Role objects without crashing', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/users')

    await expect(page.getByText('مدیر ارشد تست').locator('visible=true').first()).toBeVisible()
    await page.getByRole('button', { name: /نقش‌ها و سطوح دسترسی/ }).click()
    await expect(page.getByText('مدیر ارشد (مالک)')).toBeVisible()
  })
})
