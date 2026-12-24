import { test, expect, type Page, type Route } from '@playwright/test'

async function seedOwner(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-smoke-token',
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
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })

async function mockSmokeApi(page: Page) {
  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url()
    if (url.includes('/appointments')) return json(route, { data: [], current_page: 1, last_page: 1, total: 0 })
    if (url.includes('/services')) return json(route, { services: [] })
    if (url.includes('/staff')) return json(route, { staff: [] })
    if (url.includes('/contacts')) return json(route, { data: [] })
    if (url.includes('/booking-v4/slots')) return json(route, { is_closed: false, reason: null, slots: [] })
    if (url.includes('/booking-v4/waitlists')) return json(route, { data: [] })
    if (url.includes('/calls/active')) return json(route, { active_calls: [] })
    if (url.includes('/reports/dashboard')) return json(route, { kpis: { answer_rate: 90, missed_calls: 0, online_agents: 3 } })
    return json(route, { data: [] })
  })
}

test.describe('Smoke tests', () => {
  test('Login page renders the sign-in form', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'VoiceReach OS' })).toBeVisible()
    await expect(page.getByText('خوش آمدید، برای دسترسی به پنل وارد شوید')).toBeVisible()
    await expect(page.getByRole('button', { name: 'ورود به حساب کاربری' })).toBeVisible()
  })

  test('Core authenticated pages load without runtime errors', async ({ page }) => {
    await seedOwner(page)
    await mockSmokeApi(page)
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.goto('/appointments')
    await expect(page.getByRole('heading', { name: /تقویم و موتور نوبت‌دهی هوشمند/ })).toBeVisible()
    await expect(page.getByText('نوبتی ثبت نشده است')).toBeVisible()
    await expect(page.getByRole('tab', { name: /نمای فهرستی و جزئیات/ })).toBeVisible()
    await expect(page.getByRole('tab', { name: /تقویم هفتگی و درگ‌ودراپ/ })).toBeVisible()
    await expect(page.getByRole('tab', { name: /نمای کانبان وضعیت پذیرش/ })).toBeVisible()
    await expect(page.getByRole('tab', { name: /اسلات‌پیکر ۴ لایه و لیست انتظار/ })).toBeVisible()

    await page.goto('/wallboard')
    await expect(page.getByText(/مانیتور دیواری زنده مرکز تماس/)).toBeVisible()
    await expect(page.getByTestId('wallboard-next-patient-panel')).toBeVisible()

    expect(pageErrors).toEqual([])
  })
})
