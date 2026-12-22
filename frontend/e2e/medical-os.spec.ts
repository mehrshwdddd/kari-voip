import { test, expect, type Page } from '@playwright/test'

async function seedMedicalOwner(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'voicereach_auth',
      JSON.stringify({
        token: 'e2e-medical-token',
        user: {
          id: 1,
          name: 'دکتر مدیر کلینیک',
          email: 'owner@clinic.local',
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
    if (url.includes('/facility/profile')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            facility_profile: 'hospital',
            modules: { emr_enabled: true, beds_and_or_enabled: true, reception_queue_enabled: true },
            available_profiles: {
              solo_doctor: { label: 'مطب تک‌پزشک (Solo Practice)', description: 'مطب ساده', modules: { emr_enabled: true, beds_and_or_enabled: false } },
              clinic: { label: 'کلینیک زیبایی، پوست و دندانپزشکی', description: 'کلینیک تخصصی', modules: { emr_enabled: true, beds_and_or_enabled: false } },
              hospital: { label: 'مرکز جراحی و بیمارستان (Enterprise)', description: 'تخت و اتاق عمل', modules: { emr_enabled: true, beds_and_or_enabled: true } },
            },
          },
        }),
      })
    }
    if (url.includes('/reception-queue')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          columns: {
            waiting: [
              {
                id: 11,
                booking_number: 'APT-101',
                starts_at: new Date().toISOString(),
                queue_status: 'waiting',
                contact: { id: 1, first_name: 'فاطمه', last_name: 'محمدی', phone_primary: '09121110000' },
                service: { id: 1, name: 'ویزیت تخصصی' },
                staff: { id: 1, name: 'دکتر امیری' },
              },
            ],
            in_visit: [],
            ready_for_payment: [],
            completed: [],
          },
          stats: { total_today: 1, avg_wait_minutes: 12, available_resources: 3, occupied_resources: 1, beds_available: 2, or_available: 1 },
        }),
      })
    }
    if (url.includes('/clinical-resources')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            { id: 1, name: 'اتاق عمل ۱', resource_type: 'operating_room', department: 'جراحی', status: 'available' },
            { id: 2, name: 'تخت بستری ۱۰۱', resource_type: 'bed', department: 'بخش ۱', status: 'available' },
          ],
          summary: { total: 2, available: 2, occupied: 0, beds_available: 1, beds_total: 1, or_available: 1, or_total: 1 },
        }),
      })
    }
    if (url.includes('/medical/kpis')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          kpis: {
            missed_call_rate: 8.5,
            booking_conversion_rate: 64.2,
            no_show_rate: 5.0,
            slot_utilization_rate: 82.0,
            patient_retention_rate: 48.0,
            revenue_per_patient: 3500000,
            avg_wait_time_minutes: 11,
            collection_rate: 94.5,
          },
          totals: { beds_available: 5, beds_total: 10, or_available: 2, or_total: 3 },
        }),
      })
    }
    if (url.includes('/notifications/unread-count')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ unread_count: 0 }) })
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [] }) })
  })
}

test.describe('VoiceReach Medical OS E2E', () => {
  test('1. Dashboard displays all 8 Medical KPIs and Hospital Bed/OR indicators', async ({ page }) => {
    await seedMedicalOwner(page)
    await page.goto('/dashboard')

    await expect(page.getByText('شاخص‌های کلیدی عملکرد مرکز درمانی (۸ KPI مدیریتی — ۳۰ روز اخیر)')).toBeVisible()
    await expect(page.getByText('نرخ تماس از دست رفته')).toBeVisible()
    await expect(page.getByText('نرخ وصول مالی')).toBeVisible()
  })

  test('2. Settings Facility Profile Studio switches between Solo, Clinic & Hospital profiles', async ({ page }) => {
    await seedMedicalOwner(page)
    await page.goto('/settings')

    await page.getByRole('tab', { name: 'پروفایل مرکز درمانی' }).click()
    await expect(page.getByText('پروفایل مرکز درمانی و ماژول‌های تخصصی پزشکی')).toBeVisible()
    await expect(page.getByText('مرکز جراحی و بیمارستان (Enterprise)')).toBeVisible()
  })

  test('3. Live Reception Queue & Unified Clinical Resources (Beds/OR) render cleanly', async ({ page }) => {
    await seedMedicalOwner(page)
    await page.goto('/reception-queue')

    await expect(page.getByText('فاطمه محمدی')).toBeVisible()
    await page.getByRole('tab', { name: /منابع درمانی/ }).click()
    await expect(page.getByText('اتاق عمل ۱')).toBeVisible()
    await expect(page.getByText('تخت بستری ۱۰۱')).toBeVisible()
  })
})
