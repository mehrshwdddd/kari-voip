import { test, expect, type Page } from '@playwright/test'

async function seedAuthenticatedSession(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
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
    if (url.includes('/notifications/unread-count')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ unread_count: 2 }),
      })
    }
    if (url.includes('/notifications')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          unread_count: 1,
          notifications: {
            total: 1,
            current_page: 1,
            last_page: 1,
            data: [
              {
                id: 1,
                category: 'workflow',
                title: 'فاکتور خودکار صادر شد',
                body: 'پس از تکمیل نوبت، فاکتور شماره ۱۰۱ ثبت گردید.',
                read_at: null,
                created_at: new Date().toISOString(),
              },
            ],
          },
        }),
      })
    }
    if (url.includes('/tasks')) {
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
              title: 'پیگیری تسویه فاکتور VIP',
              description: 'تماس با مشتری جهت تایید رسید',
              status: 'todo',
              priority: 'urgent',
              assignee: { id: 1, name: 'مدیر ارشد تست' },
            },
          ],
        }),
      })
    }
    if (url.includes('/automation-workflows/meta')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          triggers: {
            'appointment.completed': 'تکمیل شدن نوبت',
            'invoice.paid': 'پرداخت شدن فاکتور',
          },
          actions: {
            create_invoice: 'صدور خودکار فاکتور',
            create_task: 'ایجاد وظیفه پیگیری',
            send_notification: 'ارسال اعلان سیستمی',
          },
        }),
      })
    }
    if (url.includes('/automation-workflows')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          workflows: [
            {
              id: 1,
              name: 'صدور فاکتور پس از ویزیت',
              trigger_event: 'appointment.completed',
              is_active: true,
              executions_count: 12,
              actions: [{ type: 'create_invoice', config: { amount: 500000 } }],
            },
          ],
          logs: [],
        }),
      })
    }
    if (url.includes('/roles')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          roles: [
            {
              id: 1,
              name: 'owner',
              label: 'مدیر ارشد (مالک)',
              is_system: true,
              users_count: 1,
              permissions: ['*'],
            },
          ],
        }),
      })
    }
    if (url.includes('/permissions')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          permissions: ['invoices.view', 'invoices.create'],
          grouped: { invoices: ['invoices.view', 'invoices.create'] },
        }),
      })
    }
    if (url.includes('/invoices')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          total: 0,
          current_page: 1,
          last_page: 1,
          data: [],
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

    // Obsidian Dark-First default -> toggle to Light -> toggle back to Dark
    const html = page.locator('html')
    await expect(html).toHaveClass(/dark/)
    const themeBtn = page.getByRole('button', { name: 'تغییر حالت شب و روز' })
    await themeBtn.click()
    await expect(html).not.toHaveClass(/dark/)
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

    await expect(page.getByText('بیماران و سرنخ‌های جدید')).toBeVisible()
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
    await expect(page.getByText('انتخابگر رنگ دلخواه (Color Picker)')).toBeVisible()

    // Verify HeroUI v3 Switch toggles genuinely flip state on click
    const switchInput = page.locator('[data-slot="switch-content"] input[type="checkbox"]').first()
    const initialChecked = await switchInput.isChecked()
    await page.locator('[data-slot="switch-content"]').first().click()
    await expect(switchInput).toBeChecked({ checked: !initialChecked })
  })

  test('6. TV Wallboard cockpit renders live SLA metrics', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/wallboard')

    await expect(page.getByRole('heading', { name: /مانیتور دیواری زنده مرکز تماس/ })).toBeVisible()
    await expect(page.getByText('نرخ پاسخگویی SLA')).toBeVisible()
  })

  test('7. Users & RBAC page renders Spatie Role objects and Custom Role builder', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/users')

    await expect(page.getByText('مدیر ارشد تست').locator('visible=true').first()).toBeVisible()
    await page.getByRole('tab', { name: /نقش‌های دلخواه و ماتریس دسترسی/ }).click()
    await expect(page.getByText('مدیر ارشد (مالک)')).toBeVisible()
  })

  test('8. Workflows Automation Builder renders active workflows and rules', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/workflows')

    await expect(page.getByText('صدور فاکتور پس از ویزیت')).toBeVisible()
  })

  test('9. Tasks Kanban & Notifications Center render cleanly', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/tasks')
    await expect(page.getByText('پیگیری تسویه فاکتور VIP')).toBeVisible()

    await page.goto('/notifications')
    await expect(page.getByText('فاکتور خودکار صادر شد')).toBeVisible()
  })

  test('10. Invoices PDF Template & Identity Studio tab renders cleanly', async ({ page }) => {
    await seedAuthenticatedSession(page)
    await page.goto('/invoices')

    await page.getByRole('button', { name: /تنظیمات قالب PDF/ }).click()
    await expect(page.getByText('جهت صفحه چاپی')).toBeVisible()
  })
})
