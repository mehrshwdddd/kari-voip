import { test, expect, type Page, type Route } from '@playwright/test'

function todayIso(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

async function seedOwner(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-booking-token',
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

interface MockState {
  reschedules: Array<{ id: number; body: Record<string, unknown> }>
  cancels: Array<{ id: number; body: Record<string, unknown> }>
  holds: Array<Record<string, unknown>>
  createdAppointments: Array<Record<string, unknown>>
  waitlistUpdates: Array<{ id: number; body: Record<string, unknown> }>
  waitlistCreates: Array<Record<string, unknown>>
}

async function mockBookingApi(page: Page): Promise<MockState> {
  const today = todayIso()
  const state: MockState = {
    reschedules: [],
    cancels: [],
    holds: [],
    createdAppointments: [],
    waitlistUpdates: [],
    waitlistCreates: [],
  }

  const appointments = [
    {
      id: 55,
      booking_number: 'APT-055',
      starts_at: `${today}T09:00:00`,
      ends_at: `${today}T09:30:00`,
      duration_minutes: 30,
      status: 'confirmed',
      total_amount: 500000,
      price: 500000,
      source: 'manual',
      notes: 'مراجعه اول',
      form_responses: { 'حساسیت دارویی': 'پنی‌سیلین' },
      contact_id: 1,
      service_id: 1,
      contact: {
        id: 1,
        first_name: 'مریم',
        last_name: 'حسینی',
        full_name: 'مریم حسینی',
        phone_primary: '09120001122',
      },
      service: { id: 1, name: 'مشاوره ایمپلنت', price: 500000 },
      staff: { id: 1, name: 'دکتر رضایی' },
    },
    {
      id: 56,
      booking_number: 'APT-056',
      starts_at: `${today}T10:30:00`,
      ends_at: `${today}T11:00:00`,
      duration_minutes: 30,
      status: 'completed',
      total_amount: 500000,
      price: 500000,
      source: 'manual',
      contact_id: 1,
      service_id: 1,
      contact: {
        id: 1,
        first_name: 'مریم',
        last_name: 'حسینی',
        full_name: 'مریم حسینی',
        phone_primary: '09120001122',
      },
      service: { id: 1, name: 'مشاوره ایمپلنت', price: 500000 },
      staff: { id: 1, name: 'دکتر رضایی' },
    },
  ]

  const waitlistEntry = {
    id: 1,
    preferred_date: today,
    preferred_time_window: 'صبح',
    status: 'waiting',
    priority: 3,
    notes: 'تماس در صورت لغو',
    contact: { id: 1, first_name: 'مریم', last_name: 'حسینی', phone_primary: '09120001122' },
    service: { id: 1, name: 'مشاوره ایمپلنت' },
    staff: { id: 1, name: 'دکتر رضایی' },
  }

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = request.url()
    const method = request.method()
    const parsed = new URL(url)
    const dateParam = parsed.searchParams.get('date') || today

    if (parsed.pathname.endsWith('/appointments') && method === 'GET') {
      return json(route, {
        data: appointments,
        current_page: 1,
        last_page: 1,
        total: appointments.length,
      })
    }
    if (parsed.pathname.endsWith('/appointments') && method === 'POST') {
      const payload = request.postDataJSON() as Record<string, unknown>
      state.createdAppointments.push(payload)
      return json(route, { message: 'نوبت با موفقیت ثبت شد.', data: { id: 99 } }, 201)
    }
    if (/\/appointments\/\d+$/.test(parsed.pathname) && method === 'PATCH') {
      const id = Number(parsed.pathname.split('/').pop())
      const payload = request.postDataJSON() as Record<string, unknown>
      if (payload.status === 'cancelled') {
        state.cancels.push({ id, body: payload })
        return json(route, { message: 'نوبت لغو شد و لیست انتظار اطلاع‌رسانی گردید.' })
      }
      state.reschedules.push({ id, body: payload })
      return json(route, { message: 'نوبت با موفقیت جابجا شد.' })
    }
    if (/\/appointments\/\d+\/(complete|confirm|no-show)$/.test(parsed.pathname) && method === 'POST') {
      return json(route, { message: 'وضعیت نوبت به‌روزرسانی شد.' })
    }

    if (parsed.pathname.endsWith('/services') && method === 'GET') {
      return json(route, {
        services: [
          {
            id: 1,
            name: 'مشاوره ایمپلنت',
            duration_minutes: 30,
            price: 500000,
            buffer_before_minutes: 0,
            buffer_after_minutes: 10,
            capacity_per_slot: 1,
            booking_form_schema: [
              { label: 'حساسیت دارویی', type: 'text', required: true },
              { label: 'توضیح تکمیلی', type: 'textarea', required: false },
            ],
          },
        ],
      })
    }
    if (parsed.pathname.endsWith('/staff') && method === 'GET') {
      return json(route, { staff: [{ id: 1, name: 'دکتر رضایی', title: 'متخصص و مشاور' }] })
    }
    if (parsed.pathname.endsWith('/contacts') && method === 'GET') {
      return json(route, {
        data: [
          {
            id: 1,
            first_name: 'مریم',
            last_name: 'حسینی',
            full_name: 'مریم حسینی',
            phone_primary: '09120001122',
          },
        ],
      })
    }

    if (parsed.pathname.endsWith('/booking-v4/slots') && method === 'GET') {
      return json(route, {
        is_closed: false,
        reason: null,
        rule_source: 'STAFF',
        work_start: '09:00',
        work_end: '13:00',
        duration_minutes: 30,
        buffer_before_minutes: 0,
        buffer_after_minutes: 10,
        capacity_per_slot: 1,
        breaks: [{ start: '11:00', end: '11:30', label: 'استراحت', source: 'STAFF' }],
        slots: [
          {
            starts_at: `${dateParam}T09:00:00`,
            ends_at: `${dateParam}T09:30:00`,
            time_label: '09:00',
            start_time: '09:00',
            end_time: '09:30',
            available: true,
            remaining_capacity: 1,
            held_count: 0,
            capacity_per_slot: 1,
          },
          {
            starts_at: `${dateParam}T10:00:00`,
            ends_at: `${dateParam}T10:30:00`,
            time_label: '10:00',
            start_time: '10:00',
            end_time: '10:30',
            available: true,
            remaining_capacity: 1,
            held_count: 0,
            capacity_per_slot: 1,
          },
          {
            starts_at: `${dateParam}T11:30:00`,
            ends_at: `${dateParam}T12:00:00`,
            time_label: '11:30',
            start_time: '11:30',
            end_time: '12:00',
            available: false,
            is_full: false,
            remaining_capacity: 0,
            held_count: 1,
            hold_expires_at: new Date(Date.now() + 4 * 60000).toISOString(),
            capacity_per_slot: 1,
            reason: 'اسلات به‌صورت موقت قفل شده است.',
          },
        ],
      })
    }
    if (parsed.pathname.endsWith('/booking-v4/holds') && method === 'POST') {
      const payload = request.postDataJSON() as Record<string, unknown>
      state.holds.push(payload)
      return json(
        route,
        {
          message: 'اسلات به مدت ۵ دقیقه قفل موقت شد.',
          data: { token: `hold-${state.holds.length}`, expires_at: new Date(Date.now() + 5 * 60000).toISOString() },
        },
        201
      )
    }
    if (parsed.pathname.endsWith('/booking-v4/waitlists') && method === 'GET') {
      return json(route, { data: [waitlistEntry] })
    }
    if (parsed.pathname.endsWith('/booking-v4/waitlists') && method === 'POST') {
      const payload = request.postDataJSON() as Record<string, unknown>
      state.waitlistCreates.push(payload)
      return json(route, { message: 'مشتری در لیست انتظار ثبت شد.', data: { id: 2 } }, 201)
    }
    if (/\/booking-v4\/waitlists\/\d+$/.test(parsed.pathname) && method === 'PUT') {
      const id = Number(parsed.pathname.split('/').pop())
      const payload = request.postDataJSON() as Record<string, unknown>
      state.waitlistUpdates.push({ id, body: payload })
      return json(route, { message: 'وضعیت لیست انتظار به‌روزرسانی شد.' })
    }

    if (parsed.pathname.endsWith('/calls/active')) {
      return json(route, { active_calls: [] })
    }
    if (parsed.pathname.endsWith('/reports/dashboard')) {
      return json(route, { kpis: { answer_rate: 94, missed_calls: 2, online_agents: 4 } })
    }

    return json(route, { data: [] })
  })

  return state
}

test.describe('Booking P3/P4 frontend regression', () => {
  test.beforeEach(async ({ page }) => {
    await seedOwner(page)
  })

  test('Appointments list shows KPI strip, filters, detail modal and cancel flow', async ({ page, isMobile }) => {
    const state = await mockBookingApi(page)
    await page.goto('/appointments')

    await expect(page.getByRole('heading', { name: /تقویم و موتور نوبت‌دهی هوشمند/ })).toBeVisible()
    await expect(page.getByTestId('appointment-row-55')).toBeVisible()
    await expect(page.getByTestId('kpi-total')).toContainText('۲')
    await expect(page.getByTestId('kpi-confirmed')).toContainText('۱')
    await expect(page.getByTestId('kpi-completed')).toContainText('۱')
    await expect(page.getByTestId('kpi-capacity')).toContainText('۲')
    await expect(page.getByTestId('kpi-waitlist')).toContainText('۱')

    if (isMobile) {
      await page.getByRole('button', { name: 'فیلترها', exact: true }).click()
    }
    await page.getByRole('button', { name: 'فیلتر وضعیت' }).click()
    await page.getByRole('option', { name: 'تأیید شده', exact: true }).click()
    if (isMobile) {
      await page.getByRole('button', { name: 'مشاهده نتایج' }).click()
    }
    await expect(page.getByRole('button', { name: 'حذف فیلتر وضعیت: تأیید شده' })).toBeVisible()
    await page.getByRole('button', { name: 'حذف فیلتر وضعیت: تأیید شده' }).click()
    await expect(page.getByRole('button', { name: 'حذف فیلتر وضعیت: تأیید شده' })).toHaveCount(0)

    await page.getByTestId('appointment-row-55').getByRole('button', { name: 'جزئیات' }).click()
    await expect(page.getByText('جزئیات نوبت')).toBeVisible()
    await expect(page.getByText('پنی‌سیلین')).toBeVisible()
    await page.getByRole('button', { name: 'بستن', exact: true }).click()

    await page.getByTestId('cancel-appointment-55').click()
    await page.getByTestId('cancel-appointment-55').getByRole('button', { name: 'تایید' }).click()
    await expect(page.getByText('نوبت لغو شد و لیست انتظار اطلاع‌رسانی گردید.').first()).toBeVisible()
    expect(state.cancels).toContainEqual({ id: 55, body: { status: 'cancelled' } })
  })

  test('Weekly calendar reschedules an appointment by drag and drop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'HTML5 drag and drop needs a desktop pointer')
    const today = todayIso()
    const state = await mockBookingApi(page)
    await page.goto('/appointments')

    await page.getByRole('tab', { name: /تقویم هفتگی و درگ‌ودراپ/ }).click()
    await expect(page.getByTestId(`calendar-day-${today}`)).toBeVisible()
    const card = page.getByTestId('calendar-appointment-55')
    await expect(card).toBeVisible()
    const target = page.getByTestId(`calendar-slot-${today}-10:00`)
    await expect(target).toBeVisible()

    await card.dragTo(target)

    await expect(page.getByText('نوبت با موفقیت جابجا شد.').first()).toBeVisible()
    expect(state.reschedules).toContainEqual({ id: 55, body: { starts_at: `${today} 10:00:00` } })
  })

  test('Slot studio holds a slot and converts a waitlist entry using the dynamic intake form', async ({ page }) => {
    const today = todayIso()
    const state = await mockBookingApi(page)
    await page.goto('/appointments')

    await page.getByRole('tab', { name: /اسلات‌پیکر ۴ لایه و لیست انتظار/ }).click()
    await expect(page.getByTestId('studio-slot-09:00')).toBeVisible()
    const waitlistRow = page.getByTestId('waitlist-entry-1')
    await expect(waitlistRow).toContainText('مریم حسینی')
    await expect(waitlistRow).toContainText('اولویت ۳')

    await page.getByTestId('studio-slot-09:00').click()
    await expect(page.getByTestId('hold-countdown').first()).toBeVisible()
    expect(state.holds).toHaveLength(1)
    expect(state.holds[0]).toMatchObject({ service_id: 1, staff_id: 1, starts_at: `${today}T09:00:00` })

    await waitlistRow.getByRole('button', { name: 'تبدیل به نوبت' }).click()
    await expect(page.getByText(/مرحله ۱: انتخاب خدمت/)).toBeVisible()
    await expect(page.getByTestId('modal-slot-09:00')).toBeVisible()
    await page.getByTestId('modal-slot-09:00').click()
    await expect(page.getByTestId('hold-countdown').last()).toBeVisible()
    await expect(page.getByTestId('hold-countdown').last()).toContainText('قفل موقت')

    await page.getByRole('button', { name: 'مرحله بعد' }).click()
    await page.getByLabel(/حساسیت دارویی/).fill('پنی‌سیلین')
    await page.getByRole('button', { name: 'ثبت نهایی نوبت' }).click()

    await expect(page.getByText('نوبت با موفقیت ثبت شد.').first()).toBeVisible()
    expect(state.createdAppointments[0]).toMatchObject({
      contact_id: 1,
      service_id: 1,
      staff_id: 1,
      starts_at: `${today} 09:00:00`,
      form_responses: { 'حساسیت دارویی': 'پنی‌سیلین' },
    })
    expect(state.waitlistUpdates).toContainEqual({ id: 1, body: { status: 'booked' } })
  })

  test('Wallboard shows the next confirmed patient and announces by speaker', async ({ page }) => {
    await page.addInitScript(() => {
      const spoken: string[] = []
      ;(window as unknown as { __spoken: string[] }).__spoken = spoken
      class FakeUtterance {
        text: string
        lang = ''
        constructor(text: string) {
          this.text = text
        }
      }
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true })
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          cancel() {},
          speak(utterance: { text: string }) {
            spoken.push(utterance.text)
          },
        },
        configurable: true,
      })
    })
    await mockBookingApi(page)
    await page.goto('/wallboard')

    await expect(page.getByTestId('wallboard-next-patient-panel')).toBeVisible()
    await expect(page.getByTestId('wallboard-next-patient')).toContainText('مریم حسینی')
    await expect(page.getByTestId('wallboard-next-patient')).toContainText('مشاوره ایمپلنت')

    await page.getByTestId('wallboard-announce-next').click()
    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)
    expect(spoken[0]).toContain('مریم حسینی')
  })
})
