import { test, expect, type Page } from '@playwright/test'

async function seedOwnerV4(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-v4-token',
        user: {
          id: 1,
          name: 'مدیر ارشد v4',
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
    if (url.includes('/custom-statuses')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          statuses: [
            {
              id: 1,
              entity_type: 'appointment',
              name: 'پذیرش‌شده در سالن',
              slug: 'checked_in',
              color: '#10b981',
              sort_order: 1,
              is_default: true,
              is_final: false,
              locks_record: false,
              converts_proforma: false,
              cancels_scheduled_sms: false,
            },
          ],
        }),
      })
    }
    if (url.includes('/treasury')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          bank_accounts: [{ id: 1, bank_name: 'ملت', owner_name: 'ویس‌ریچ', card_number: '6104-3378-1111-2222' }],
          pos_terminals: [{ id: 1, title: 'پوز پذیرش ۱', bank_name: 'سامان', terminal_id: '88776655' }],
        }),
      })
    }
    if (url.includes('/booking-v4/slots')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          is_closed: false,
          reason: null,
          capacity_per_slot: 2,
          slots: [
            {
              starts_at: '2026-12-03T09:00:00Z',
              ends_at: '2026-12-03T09:30:00Z',
              time_label: '09:00',
              end_label: '09:30',
              available: true,
              remaining_capacity: 2,
              held_count: 0,
            },
          ],
        }),
      })
    }
    if (url.includes('/booking-v4/waitlists')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              id: 1,
              preferred_date: '2026-12-03',
              status: 'waiting',
              contact: { id: 1, first_name: 'مریم', last_name: 'حسینی', phone_primary: '09120001122' },
              service: { id: 1, name: 'مشاوره ایمپلنت' },
            },
          ],
        }),
      })
    }
    if (url.includes('/services')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ services: [{ id: 1, name: 'مشاوره ایمپلنت', price: 500000 }] }),
      })
    }
    if (url.includes('/staff')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ staff: [{ id: 1, name: 'دکتر رضایی' }] }),
      })
    }
    if (url.includes('/contacts')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 1, first_name: 'مریم', last_name: 'حسینی', phone_primary: '09120001122' }],
        }),
      })
    }
    if (url.includes('/automation-workflows')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          workflows: [{ id: 1, name: 'پذیرش VIP', trigger_event: 'appointment.completed', is_active: true, executions_count: 3, actions: [] }],
          logs: [],
        }),
      })
    }
    if (url.includes('/stateful-workflows/instances')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 10, workflow_id: 1, workflow: { id: 1, name: 'پذیرش VIP' }, subject_type: 'appointment', subject_id: 55, current_node_key: 'wait_task', status: 'waiting_task' }],
        }),
      })
    }
    if (url.includes('/notifications/preferences')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          preferences: {},
          quiet_hours: { quiet_hours_enabled: true, quiet_hours_start: '22:00', quiet_hours_end: '08:00', allow_urgent_during_quiet: true },
        }),
      })
    }
    if (url.includes('/notifications/broadcasts')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 1, title: 'بخشنامه جدید', body: 'ساعت کاری تغییر کرد', priority: 'urgent', recipients_count: 15, sent_at: new Date().toISOString() }],
        }),
      })
    }
    if (url.includes('/notifications/unread-count')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ unread_count: 1 }) })
    }
    if (url.includes('/notifications')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ unread_count: 1, notifications: { current_page: 1, last_page: 1, total: 0, data: [] } }),
      })
    }
    if (url.includes('/messages/balance')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ provider: 'Kavenegar', sender_number: '2000500', balance_rial: 14500000, remaining_sms_estimate: 4850 }),
      })
    }
    if (url.includes('/messages/scheduled')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [{ id: 5, to_address: '09121234567', subject: 'Pattern: reminder', status: 'scheduled' }] }),
      })
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [] }) })
  })
}

test.describe('VoiceReach OS Enterprise v4.0 Functional E2E', () => {
  test('1. Settings page StatusBuilder and Treasury tabs render cleanly', async ({ page }) => {
    await seedOwnerV4(page)
    await page.goto('/settings')

    await page.getByRole('tab', { name: /وضعیت‌ساز پویا/ }).click()
    await expect(page.getByText('پذیرش‌شده در سالن')).toBeVisible()

    await page.getByRole('tab', { name: /خزانه، کارتخوان و شماره‌گذاری/ }).click()
    await expect(page.getByText('پوز پذیرش ۱')).toBeVisible()
  })

  test('2. Appointments 4-Layer SlotPicker & Waitlist tab renders slots and waitlist', async ({ page }) => {
    await seedOwnerV4(page)
    await page.goto('/appointments')

    await page.getByRole('tab', { name: /اسلات‌پیکر ۴ لایه و لیست انتظار/ }).click()
    await expect(page.getByText('09:00')).toBeVisible()
    await expect(page.getByText('مریم حسینی', { exact: true })).toBeVisible()
  })

  test('3. Workflows Visual Graph Studio & Active Instances tab renders cleanly', async ({ page }) => {
    await seedOwnerV4(page)
    await page.goto('/workflows')

    await page.getByRole('tab', { name: /طراح گراف بصری و پرونده‌های زنده/ }).click()
    await expect(page.getByText('پرونده‌های زنده در جریان (Active Workflow Instances)')).toBeVisible()
    await expect(page.getByText('wait_task')).toBeVisible()
  })

  test('4. Notifications Quiet Hours & Broadcast tab + Messaging Pattern SMS Bar render cleanly', async ({ page }) => {
    await seedOwnerV4(page)
    await page.goto('/notifications')

    await page.getByRole('tab', { name: /ساعات سکوت و اطلاعیه همگانی/ }).click()
    await expect(page.getByText('ساعات سکوت هوشمند (Quiet Hours) و ماتریس کانال‌ها')).toBeVisible()
    await expect(page.getByText('بخشنامه جدید')).toBeVisible()

    await page.goto('/messaging')
    await expect(page.getByText('ارسال پیامک خدماتی پترنی (عبور از بلک‌لیست)')).toBeVisible()
    await expect(page.getByText('09121234567')).toBeVisible()
  })
})
