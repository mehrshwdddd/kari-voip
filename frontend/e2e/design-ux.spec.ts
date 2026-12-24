import { test, expect, type Page, type Route } from '@playwright/test'

async function seedOwner(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-design-token',
        user: {
          id: 1,
          name: 'مدیر کلینیک',
          email: 'owner@clinic.local',
          phone: '09121234567',
          roles: ['owner'],
          permissions: ['*'],
          branch: { id: 1, name: 'شعبه مرکزی' },
        },
      })
    )
  })
}

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

async function mockDesignApi(page: Page) {
  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url()
    if (url.includes('/invoices?')) {
      return json(route, {
        data: [
          {
            id: 21,
            invoice_number: 'INV-2026-021',
            contact_id: 7,
            contact: { id: 7, first_name: 'سارا', last_name: 'محمدی', phone_primary: '09121110000' },
            issue_date: '2026-12-20',
            total_amount: '1000000',
            paid_amount: '0',
            remaining_amount: '1000000',
            status: 'sent',
          },
        ],
        current_page: 1,
        last_page: 1,
        total: 1,
      })
    }
    if (url.includes('/calls?')) {
      return json(route, {
        data: [
          {
            id: 501,
            direction: 'inbound',
            status: 'answered',
            caller_number: '09121110000',
            callee_number: '02188880000',
            duration_seconds: 145,
            started_at: '2026-12-20T10:00:00Z',
            has_recording: true,
            contact: { id: 7, first_name: 'سارا', last_name: 'محمدی', phone_primary: '09121110000' },
            user: { id: 1, name: 'مدیر کلینیک' },
          },
        ],
        current_page: 1,
        last_page: 1,
        total: 1,
        stats: { total_calls: 1, missed_calls: 0, avg_duration: 145 },
      })
    }
    if (url.includes('/insurances')) {
      return json(route, {
        data: [
          {
            id: 1,
            name: 'بیمه تکمیلی',
            code: 'complementary',
            coverage_percent: 70,
            max_coverage_amount: 500000,
            is_active: true,
          },
        ],
      })
    }
    if (url.includes('/contacts')) {
      return json(route, {
        data: [
          {
            id: 7,
            first_name: 'سارا',
            last_name: 'محمدی',
            full_name: 'سارا محمدی',
            phone_primary: '09121110000',
            credit_balance: 0,
            status: 'active',
          },
        ],
        current_page: 1,
        last_page: 1,
        total: 1,
      })
    }
    if (url.includes('/branches')) {
      return json(route, { data: [{ id: 1, name: 'شعبه مرکزی', is_active: true }] })
    }
    if (url.includes('/services')) return json(route, { services: [], data: [] })
    if (url.includes('/staff')) return json(route, { staff: [], data: [] })
    if (url.includes('/booking-v4/slots')) {
      return json(route, { is_closed: false, reason: null, slots: [] })
    }
    if (url.includes('/booking-v4/waitlists')) return json(route, { data: [] })
    if (url.includes('/reports/dashboard')) {
      return json(route, { kpis: { answer_rate: 90, missed_calls: 0, online_agents: 3 } })
    }
    return json(route, { data: [] })
  })
}

const isMobileProject = (projectName: string) => projectName.startsWith('mobile')

test.describe('Design system and responsive UX', () => {
  test.beforeEach(async ({ page }) => {
    await seedOwner(page)
    await mockDesignApi(page)
  })

  test('custom select replaces native select and picks an option', async ({ page }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.goto('/insurance')
    await expect(page.getByRole('heading', { name: /مدیریت بیمه/ })).toBeVisible()
    await expect(page.locator('select')).toHaveCount(0)

    const selects = page.getByRole('combobox')
    await selects.nth(1).click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await expect(page.getByRole('option', { name: 'بیمه تکمیلی' })).toBeVisible()
    await page.getByRole('option', { name: 'بیمه تکمیلی' }).click()
    await expect(selects.nth(1)).toContainText('بیمه تکمیلی')
    expect(pageErrors).toEqual([])
  })

  test('mobile tab bars stay in a single row and pages do not overflow', async ({ page }, testInfo) => {
    test.skip(!isMobileProject(testInfo.project.name), 'mobile only')

    for (const path of ['/appointments', '/settings']) {
      await page.goto(path)
      await expect(page.getByRole('tablist').first()).toBeVisible()
      const metrics = await page.evaluate(() => {
        const tablist = document.querySelector('[role="tablist"]') as HTMLElement | null
        return {
          tablistHeight: tablist ? Math.round(tablist.getBoundingClientRect().height) : 0,
          docWidth: document.documentElement.scrollWidth,
          viewport: window.innerWidth,
        }
      })
      expect(metrics.tablistHeight).toBeLessThanOrEqual(68)
      expect(metrics.docWidth).toBeLessThanOrEqual(metrics.viewport + 1)
    }
  })

  test('invoices and calls render mobile cards without horizontal overflow', async ({ page }, testInfo) => {
    test.skip(!isMobileProject(testInfo.project.name), 'mobile only')

    await page.goto('/invoices')
    const invoiceCard = page.getByTestId('invoice-mobile-card')
    await expect(invoiceCard.first()).toBeVisible()
    await expect(invoiceCard.first()).toContainText('INV-2026-021')
    await expect(invoiceCard.first()).toContainText('سارا محمدی')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)

    await page.goto('/calls')
    const callCard = page.getByTestId('call-mobile-card')
    await expect(callCard.first()).toBeVisible()
    await expect(callCard.first()).toContainText('سارا محمدی')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  })

  test('mobile invoice modal keeps its action visible and customer select works', async ({ page }, testInfo) => {
    test.skip(!isMobileProject(testInfo.project.name), 'mobile only')

    await page.goto('/invoices')
    await page.getByRole('button', { name: /صدور فاکتور جدید/ }).click()
    const dialog = page.getByRole('dialog').first()
    await expect(dialog).toBeVisible()

    await dialog.getByRole('combobox').first().click()
    await expect(dialog.getByRole('listbox')).toBeVisible()
    await page.getByRole('option', { name: /سارا محمدی/ }).click()
    await expect(dialog.getByRole('combobox').first()).toContainText('سارا محمدی')

    const submit = dialog.getByRole('button', { name: 'صدور فاکتور و نمایش چاپگر رسید' })
    await expect(submit).toBeVisible()
    const box = await submit.boundingBox()
    const viewport = page.viewportSize()
    expect(box).not.toBeNull()
    if (box && viewport) {
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1)
    }
  })

  test('mobile filter sheet closes with Escape and mobile FAB is hidden', async ({ page }, testInfo) => {
    test.skip(!isMobileProject(testInfo.project.name), 'mobile only')

    await page.goto('/appointments')
    await expect(page.getByRole('heading', { name: /تقویم و موتور نوبت‌دهی هوشمند/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'اقدامات سریع' })).toBeHidden()

    await page.getByRole('button', { name: 'فیلترها', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'فیلترها' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'فیلترها' })).toBeHidden()
  })
})
