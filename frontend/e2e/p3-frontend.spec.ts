import { test, expect, type Page, type Route } from '@playwright/test'

async function seedOwner(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-p3-token',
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

const contactsFixture = [
  { id: 7, first_name: 'سارا', last_name: 'محمدی', phone_primary: '09121110000', loyalty_points: 120 },
  { id: 8, first_name: 'علی', last_name: 'رضایی', phone_primary: '09122220000', loyalty_points: 30 },
]

const insurancesFixture = [
  {
    id: 1,
    name: 'بیمه تکمیلی',
    code: 'complementary',
    coverage_percent: 70,
    max_coverage_amount: 500000,
    is_active: true,
  },
]

const invoicesFixture = [
  {
    id: 21,
    invoice_number: 'INV-2026-021',
    total_amount: '1000000',
    paid_amount: '0',
    remaining_amount: '1000000',
  },
]

async function mockP3Api(page: Page) {
  let insurances = [...insurancesFixture]
  let loyaltyBalance = 120
  let qaItems: Array<Record<string, unknown>> = [
    {
      id: 1,
      score: 85,
      engine: 'heuristic',
      summary: 'مکالمه حرفه‌ای و مودبانه بود.',
      criteria: { greeting: true, empathy: true, resolution: false },
    },
  ]
  let intakeSubmitted = false
  let lastIntakePayload: Record<string, unknown> | null = null

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = request.url()
    const method = request.method()

    // Insurance endpoints
    if (url.endsWith('/insurances') && method === 'GET') {
      return json(route, { data: insurances })
    }
    if (url.endsWith('/insurances') && method === 'POST') {
      const payload = request.postDataJSON() as Record<string, unknown>
      const created = {
        id: 2,
        name: String(payload.name ?? ''),
        code: String(payload.code ?? ''),
        coverage_percent: Number(payload.coverage_percent ?? 0),
        max_coverage_amount: Number(payload.max_coverage_amount ?? 0),
        is_active: true,
      }
      insurances = [...insurances, created]
      return json(route, { message: 'بیمه جدید ثبت شد.', data: created }, 201)
    }
    if (/\/insurances\/\d+$/.test(url) && method === 'DELETE') {
      const id = Number(url.split('/').pop())
      insurances = insurances.filter((item) => item.id !== id)
      return json(route, { message: 'بیمه حذف شد.' })
    }
    if (/\/contacts\/\d+\/insurance$/.test(url) && method === 'POST') {
      return json(route, { message: 'بیمه‌نامه ثبت شد.' }, 201)
    }
    if (/\/invoices\/\d+\/apply-insurance$/.test(url) && method === 'POST') {
      return json(route, {
        message: 'سهم بیمه اعمال شد.',
        data: {
          invoice_id: 21,
          invoice_number: 'INV-2026-021',
          insurance_coverage_amount: '700000',
          remaining_amount: '300000',
        },
      })
    }

    // Loyalty endpoints
    if (/\/contacts\/\d+\/loyalty$/.test(url) && method === 'GET') {
      return json(route, {
        points_balance: loyaltyBalance,
        data: [
          { id: 1, points: 120, type: 'earn', reason: 'معرفی دوست', created_at: '2026-12-20T10:00:00Z' },
        ],
      })
    }
    if (/\/contacts\/\d+\/loyalty\/(earn|redeem)$/.test(url) && method === 'POST') {
      const payload = request.postDataJSON() as { points: number }
      const action = url.endsWith('/earn') ? 'earn' : 'redeem'
      loyaltyBalance += action === 'earn' ? Number(payload.points) : -Number(payload.points)
      return json(route, {
        message: action === 'earn' ? 'امتیاز افزوده شد.' : 'امتیاز استفاده شد.',
        points_balance: loyaltyBalance,
      })
    }

    // Treatment plan endpoints
    if (/\/contacts\/\d+\/treatment-plans$/.test(url) && method === 'GET') {
      return json(route, {
        data: [
          {
            id: 11,
            title: 'طرح درمان دندان ۱۶',
            status: 'active',
            total_amount: '800000',
            notes: 'نیاز به ترمیم کامپوزیت',
            created_at: '2026-12-20T10:00:00Z',
            items: [
              { id: 111, procedure_name: 'ترمیم کامپوزیت', tooth_number: '16', status: 'planned', price: '800000' },
            ],
          },
        ],
      })
    }
    if (/\/contacts\/\d+\/treatment-plans$/.test(url) && method === 'POST') {
      return json(route, { message: 'طرح درمان ثبت شد.', data: { id: 12 } }, 201)
    }
    if (/\/treatment-plan-items\/\d+$/.test(url) && method === 'PUT') {
      return json(route, { message: 'وضعیت آیتم به‌روزرسانی شد.' })
    }

    // Call QA endpoints
    if (/\/calls\/\d+\/qa$/.test(url) && method === 'GET') {
      return json(route, { data: qaItems })
    }
    if (/\/calls\/\d+\/qa$/.test(url) && method === 'POST') {
      qaItems = [
        ...qaItems,
        {
          id: 2,
          score: 92,
          engine: 'ai-qa',
          summary: 'ارزیابی هوشمند انجام شد.',
          criteria: { greeting: true },
        },
      ]
      return json(route, { message: 'ارزیابی کیفیت تماس ثبت شد.', data: qaItems[qaItems.length - 1] }, 201)
    }
    if (url.includes('/invoices?') && method === 'GET') {
      return json(route, { data: invoicesFixture })
    }
    if (url.includes('/calls?') && method === 'GET') {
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

    // Contacts / contact profile
    if (/\/contacts\/\d+\/timeline$/.test(url)) {
      return json(route, { timeline: [] })
    }
    if (/\/contacts\/\d+\/duplicates$/.test(url)) {
      return json(route, { duplicates: [] })
    }
    if (/\/contacts\/\d+$/.test(url) && method === 'GET') {
      return json(route, {
        contact: {
          id: 7,
          first_name: 'سارا',
          last_name: 'محمدی',
          full_name: 'سارا محمدی',
          phone_primary: '09121110000',
          email: 'sara@example.com',
          national_id: '0012345678',
          status: 'active',
          loyalty_points: loyaltyBalance,
          credit_balance: '0',
          total_debt: '0',
          is_vip: true,
          notes_list: [],
          custom_fields: {},
          branch: { id: 1, name: 'شعبه مرکزی' },
        },
      })
    }
    if (url.includes('/contacts?') && method === 'GET') {
      return json(route, { data: contactsFixture })
    }

    // Portal endpoints
    if (url.endsWith('/portal/overview')) {
      return json(route, {
        contact: { id: 7, first_name: 'سارا', last_name: 'محمدی', phone_primary: '09121110000', total_debt: 300000 },
        stats: { upcoming_appointments: 1, unpaid_invoices: 1, total_debt: 300000 },
        appointments: [
          { id: 1, starts_at: '2026-12-25T09:30:00Z', status: 'confirmed', service: { name: 'ویزیت تخصصی' } },
        ],
        invoices: [
          { id: 21, invoice_number: 'INV-2026-021', issue_date: '2026-12-20', total_amount: 1000000, remaining_amount: 300000, status: 'sent' },
        ],
      })
    }
    if (url.endsWith('/portal/invoices')) {
      return json(route, {
        data: [
          { id: 21, invoice_number: 'INV-2026-021', issue_date: '2026-12-20', total_amount: 1000000, remaining_amount: 300000, status: 'sent' },
        ],
      })
    }
    if (url.endsWith('/portal/appointments')) {
      return json(route, {
        data: [
          { id: 1, starts_at: '2026-12-25T09:30:00Z', status: 'confirmed', service: { name: 'ویزیت تخصصی' }, staff: { name: 'دکتر امیری' } },
        ],
      })
    }
    if (url.endsWith('/portal/intake') && method === 'POST') {
      intakeSubmitted = true
      lastIntakePayload = request.postDataJSON() as Record<string, unknown>
      return json(route, { message: 'فرم پذیرش آنلاین با موفقیت ثبت شد.' }, 201)
    }

    // Settings / plan usage
    if (url.endsWith('/plan/usage')) {
      return json(route, {
        plan: {
          tier: 'community',
          license_enforced: false,
          license_valid: null,
          max_users: 10,
          remaining_users: 5,
          features: ['crm', 'appointments', 'billing', 'portal'],
        },
        usage: { users: 5, branches: 2, contacts: 42, contact_files: 7, storage_bytes: 5242880 },
      })
    }
    if (url.endsWith('/company')) {
      return json(route, {
        company: {
          name: 'کلینیک لبخند',
          phone: '02188880000',
          address: 'تهران',
          economic_code: '',
          national_id: '',
          logo_url: '',
        },
      })
    }
    if (url.endsWith('/voip/config')) {
      return json(route, { integration: { provider: 'manual', is_active: false, config: {} } })
    }

    return json(route, { data: [] })
  })

  return {
    getIntakeSubmitted: () => intakeSubmitted,
    getLastIntakePayload: () => lastIntakePayload,
  }
}

test.describe('P3 frontend screens', () => {
  test.beforeEach(async ({ page }) => {
    await seedOwner(page)
  })

  test('Insurance management page creates insurance and applies coverage to invoice', async ({ page }) => {
    await mockP3Api(page)
    await page.goto('/insurance')

    await expect(page.getByRole('heading', { name: /مدیریت بیمه/ })).toBeVisible()
    await expect(page.getByTestId('insurance-row')).toHaveCount(1)
    await expect(page.getByText('بیمه تکمیلی').first()).toBeVisible()

    await page.getByLabel('نام بیمه').fill('بیمه دانا')
    await page.getByLabel('کد بیمه').fill('dana')
    await page.getByLabel('درصد پوشش').fill('80')
    await page.getByLabel('سقف پوشش (تومان)').fill('600000')
    await page.getByRole('button', { name: 'ثبت بیمه', exact: true }).click()
    await expect(page.getByText('بیمه جدید ثبت شد.')).toBeVisible()
    await expect(page.getByTestId('insurance-row')).toHaveCount(2)

    const selects = page.getByRole('combobox')
    await selects.nth(2).click()
    await page.getByRole('option', { name: /INV-2026-021/ }).click()
    await selects.nth(3).click()
    await page.getByRole('option', { name: 'بیمه تکمیلی' }).click()
    await page.getByRole('button', { name: 'اعمال سهم بیمه' }).click()

    const result = page.getByTestId('insurance-apply-result')
    await expect(result).toBeVisible()
    await expect(result).toContainText('۷۰۰,۰۰۰')
    await expect(result).toContainText('۳۰۰,۰۰۰')
  })

  test('Loyalty page shows balance and earns/redeems points', async ({ page }) => {
    await mockP3Api(page)
    await page.goto('/loyalty')

    await expect(page.getByRole('heading', { name: /باشگاه مشتریان و امتیازها/ })).toBeVisible()
    await expect(page.getByTestId('loyalty-balance')).toContainText('۱۲۰')

    await page.getByLabel('تعداد امتیاز').fill('50')
    await page.getByLabel('دلیل / توضیح').fill('تولد مشتری')
    await page.getByRole('button', { name: 'افزودن امتیاز' }).click()
    await expect(page.getByText('امتیاز افزوده شد.')).toBeVisible()
    await expect(page.getByTestId('loyalty-balance')).toContainText('۱۷۰')

    await page.getByLabel('تعداد امتیاز').fill('20')
    await page.getByRole('button', { name: 'استفاده از امتیاز' }).click()
    await expect(page.getByText('امتیاز استفاده شد.')).toBeVisible()
    await expect(page.getByTestId('loyalty-balance')).toContainText('۱۵۰')
  })

  test('Contact profile has loyalty and treatment plan tabs', async ({ page }) => {
    await mockP3Api(page)
    await page.goto('/contacts/7')

    await expect(page.getByText('سارا محمدی').first()).toBeVisible({ timeout: 15000 })

    await page.getByRole('button', { name: /باشگاه مشتریان/ }).click()
    await expect(page.getByTestId('loyalty-balance')).toContainText('۱۲۰')
    await expect(page.getByText('معرفی دوست')).toBeVisible()

    await page.getByRole('button', { name: 'طرح درمان ساختارمند' }).click()
    await expect(page.getByTestId('treatment-plan-card')).toHaveCount(1)
    await expect(page.getByRole('cell', { name: 'ترمیم کامپوزیت', exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'تکمیل آیتم' }).click({ force: true })
    await expect(page.getByText('وضعیت آیتم به‌روزرسانی شد.')).toBeVisible()

    await page.getByLabel('عنوان طرح درمان').fill('طرح درمان جدید')
    await page.getByLabel('نام اقدام').fill('جرم‌گیری')
    await page.getByLabel('هزینه (تومان)').fill('300000')
    await page.getByRole('button', { name: 'ثبت طرح درمان' }).click({ force: true })
    await expect(page.getByText('طرح درمان ثبت شد.')).toBeVisible()
  })

  test('Calls page QA modal lists scores and submits a new evaluation', async ({ page }) => {
    await mockP3Api(page)
    await page.goto('/calls')

    await expect(page.getByText('سارا محمدی').filter({ visible: true }).first()).toBeVisible({ timeout: 15000 })
    await page.getByRole('button', { name: 'ارزیابی کیفیت' }).filter({ visible: true }).first().click()

    await expect(page.getByText('ارزیابی کیفیت تماس (Call QA)')).toBeVisible()
    await expect(page.getByTestId('call-qa-item')).toHaveCount(1)
    await expect(page.getByTestId('call-qa-item').first()).toContainText('۸۵')
    await expect(page.getByText('مکالمه حرفه‌ای و مودبانه بود.')).toBeVisible()

    await page.getByPlaceholder('متن مکالمه را در صورت وجود وارد کنید...').fill('سلام، وقت بخیر...')
    await page.getByRole('button', { name: 'ثبت ارزیابی' }).click()
    await expect(page.getByText('ارزیابی کیفیت تماس ثبت شد.')).toBeVisible()
    await expect(page.getByTestId('call-qa-item')).toHaveCount(2)
  })

  test('Portal dashboard has invoice history, appointments, and online intake form', async ({ page }) => {
    const state = await mockP3Api(page)
    await page.addInitScript(() => {
      localStorage.setItem('voicereach_portal_token', 'vrp_e2e_token')
      localStorage.setItem('voicereach_portal_contact', JSON.stringify({ id: 7 }))
    })
    await page.goto('/portal/dashboard')

    await expect(page.getByText(/پورتال مشتریان — سارا محمدی/)).toBeVisible({ timeout: 15000 })
    await expect(page.getByRole('tab', { name: 'خلاصه' })).toHaveAttribute('aria-selected', 'true')

    await page.getByRole('tab', { name: 'تاریخچه فاکتورها' }).click()
    await expect(page.getByTestId('portal-invoice-row')).toHaveCount(1)
    await expect(page.getByTestId('portal-invoice-row')).toContainText('INV-2026-021')

    await page.getByRole('tab', { name: 'تاریخچه نوبت‌ها' }).click()
    await expect(page.getByTestId('portal-appointment-row')).toHaveCount(1)
    await expect(page.getByTestId('portal-appointment-row')).toContainText('ویزیت تخصصی')

    await page.getByRole('tab', { name: 'فرم پذیرش آنلاین' }).click()
    await page.getByPlaceholder('حساسیت‌ها و آلرژی‌ها').fill('پنی‌سیلین')
    await page.getByPlaceholder('داروهای مصرفی فعلی').fill('استامینوفن')
    await page.getByPlaceholder('بیماری‌های مزمن / سابقه پزشکی').fill('فشار خون')
    await page.getByPlaceholder('نام تماس اضطراری').fill('علی محمدی')
    await page.getByPlaceholder('شماره تماس اضطراری (09xxxxxxxxx)').fill('09120000001')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'ثبت فرم پذیرش آنلاین' }).click()

    await expect(page.getByTestId('portal-intake-success')).toContainText('فرم پذیرش آنلاین با موفقیت ثبت شد.')
    expect(state.getIntakeSubmitted()).toBe(true)
    expect(state.getLastIntakePayload()).toMatchObject({
      allergies: 'پنی‌سیلین',
      emergency_contact_phone: '09120000001',
      consent: true,
    })
  })

  test('Settings plan usage tab shows plan limits and consumption', async ({ page }) => {
    await mockP3Api(page)
    await page.goto('/settings')

    await page.getByRole('tab', { name: 'پلن و مصرف' }).click()
    await expect(page.getByTestId('plan-tier')).toContainText('Community')
    await expect(page.getByTestId('plan-users')).toContainText('۵')
    await expect(page.getByTestId('plan-users')).toContainText('۱۰')
    await expect(page.getByText('حالت بدون لایسنس اجباری')).toBeVisible()
    await expect(page.getByText('مدیریت مشتریان')).toBeVisible()
    await expect(page.getByText('حجم فایل‌های پزشکی')).toBeVisible()
  })
})
