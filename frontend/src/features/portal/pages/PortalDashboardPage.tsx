import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Chip } from '@heroui/react'
import {
  CalendarDaysIcon,
  DocumentTextIcon,
  PhoneArrowUpRightIcon,
  ArrowRightStartOnRectangleIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline'
import axios from 'axios'
import { formatToman } from '../../../lib/currency'

interface PortalOverviewData {
  contact: {
    id: number
    first_name: string
    last_name: string
    phone_primary: string
    total_debt: number
  }
  stats: {
    upcoming_appointments: number
    unpaid_invoices: number
    total_debt: number
  }
  appointments: Array<{
    id: number
    starts_at: string
    status: string
    service?: { name: string }
    staff?: { name: string }
  }>
  invoices: Array<{
    id: number
    invoice_number: string
    issue_date: string
    total_amount: number
    remaining_amount: number
    status: string
  }>
}

interface PortalInvoice {
  id: number
  invoice_number: string
  issue_date: string
  total_amount: number | string
  remaining_amount: number | string
  status: string
}

interface PortalAppointment {
  id: number
  starts_at: string
  status: string
  service?: { name?: string } | null
  staff?: { name?: string } | null
}

type PortalTab = 'overview' | 'appointments' | 'invoices' | 'intake'

export const PortalDashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const [data, setData] = useState<PortalOverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [subject, setSubject] = useState('')
  const [preferredTime, setPreferredTime] = useState('')
  const [callbackSuccess, setCallbackSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<PortalTab>('overview')
  const [invoices, setInvoices] = useState<PortalInvoice[]>([])
  const [appointments, setAppointments] = useState<PortalAppointment[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [intakeAllergies, setIntakeAllergies] = useState('')
  const [intakeMedications, setIntakeMedications] = useState('')
  const [intakeConditions, setIntakeConditions] = useState('')
  const [emergencyName, setEmergencyName] = useState('')
  const [emergencyPhone, setEmergencyPhone] = useState('')
  const [intakeConsent, setIntakeConsent] = useState(false)
  const [intakeSuccess, setIntakeSuccess] = useState<string | null>(null)
  const [intakeError, setIntakeError] = useState<string | null>(null)
  const [intakeSubmitting, setIntakeSubmitting] = useState(false)

  const token = localStorage.getItem('voicereach_portal_token')

  useEffect(() => {
    if (!token) {
      navigate('/portal', { replace: true })
      return
    }

    axios
      .get('/api/v1/portal/overview', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setData(res.data))
      .catch(() => {
        localStorage.removeItem('voicereach_portal_token')
        navigate('/portal', { replace: true })
      })
      .finally(() => setLoading(false))
  }, [navigate, token])

  useEffect(() => {
    if (!token || (activeTab !== 'invoices' && activeTab !== 'appointments')) return
    if (activeTab === 'invoices' && invoices.length > 0) return
    if (activeTab === 'appointments' && appointments.length > 0) return

    let active = true
    setHistoryLoading(true)
    axios
      .get(`/api/v1/portal/${activeTab}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res.data?.data) ? res.data.data : []
        if (activeTab === 'invoices') setInvoices(rows)
        else setAppointments(rows)
      })
      .catch(() => {
        if (!active) return
        if (activeTab === 'invoices') setInvoices([])
        else setAppointments([])
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, token])

  const handleLogout = () => {
    localStorage.removeItem('voicereach_portal_token')
    localStorage.removeItem('voicereach_portal_contact')
    navigate('/portal')
  }

  const handleRequestCallback = async () => {
    if (!subject.trim() || !token) return
    const res = await axios.post(
      '/api/v1/portal/callback',
      { subject, preferred_time: preferredTime },
      { headers: { Authorization: `Bearer ${token}` } }
    )
    setCallbackSuccess(res.data.message)
    setSubject('')
    setPreferredTime('')
  }

  const handleSubmitIntake = async () => {
    if (!token || !intakeConsent) return
    setIntakeSubmitting(true)
    setIntakeError(null)
    setIntakeSuccess(null)
    try {
      const res = await axios.post(
        '/api/v1/portal/intake',
        {
          allergies: intakeAllergies || null,
          medications: intakeMedications || null,
          chronic_conditions: intakeConditions || null,
          emergency_contact_name: emergencyName || null,
          emergency_contact_phone: emergencyPhone || null,
          consent: intakeConsent,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setIntakeSuccess(res.data.message || 'فرم پذیرش آنلاین ثبت شد.')
      setIntakeAllergies('')
      setIntakeMedications('')
      setIntakeConditions('')
      setEmergencyName('')
      setEmergencyPhone('')
      setIntakeConsent(false)
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } }
      setIntakeError(
        apiError.response?.data?.errors?.emergency_contact_phone?.[0] ||
          apiError.response?.data?.message ||
          'ثبت فرم پذیرش ناموفق بود.'
      )
    } finally {
      setIntakeSubmitting(false)
    }
  }

  if (loading || !data) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-xs text-slate-500" dir="rtl">
        در حال بارگذاری پورتال مشتریان...
      </div>
    )
  }

  const tabs: Array<{ id: PortalTab; label: string }> = [
    { id: 'overview', label: 'خلاصه' },
    { id: 'appointments', label: 'تاریخچه نوبت‌ها' },
    { id: 'invoices', label: 'تاریخچه فاکتورها' },
    { id: 'intake', label: 'فرم پذیرش آنلاین' },
  ]

  return (
    <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-950" dir="rtl">
      <header className="sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div>
            <div className="text-sm font-black text-slate-900 dark:text-white">
              پورتال مشتریان — {data.contact.first_name} {data.contact.last_name}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {data.contact.phone_primary}
            </div>
          </div>
          <Button size="sm" variant="danger-soft" onPress={handleLogout}>
            <ArrowRightStartOnRectangleIcon className="h-4 w-4" />
            خروج
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
        {/* Portal Tabs */}
        <div role="tablist" className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <>
            {/* KPI Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Card.Content className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">نوبت‌های پیش‌رو</div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                      {data.stats.upcoming_appointments}
                    </div>
                  </div>
                  <CalendarDaysIcon className="h-8 w-8 text-blue-600" />
                </Card.Content>
              </Card>

              <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Card.Content className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">فاکتورهای باز</div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                      {data.stats.unpaid_invoices}
                    </div>
                  </div>
                  <DocumentTextIcon className="h-8 w-8 text-amber-500" />
                </Card.Content>
              </Card>

              <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Card.Content className="p-4">
                  <div className="text-xs text-slate-500">مانده حساب</div>
                  <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                    {formatToman(data.stats.total_debt)}
                  </div>
                </Card.Content>
              </Card>
            </div>

            {/* Appointments & Invoices */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Card.Content className="p-5 space-y-3">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    نوبت‌های من
                  </h2>
                  {data.appointments.length === 0 ? (
                    <p className="text-xs text-slate-400">هنوز نوبتی برای شما ثبت نشده است.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.appointments.map((apt) => (
                        <div
                          key={apt.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 p-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {apt.service?.name || 'نوبت مشاوره'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {new Date(apt.starts_at).toLocaleString('fa-IR')}
                            </div>
                          </div>
                          <Chip size="sm" variant="soft" color="accent">
                            {apt.status}
                          </Chip>
                        </div>
                      ))}
                    </div>
                  )}
                </Card.Content>
              </Card>

              <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Card.Content className="p-5 space-y-3">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    فاکتورهای من
                  </h2>
                  {data.invoices.length === 0 ? (
                    <p className="text-xs text-slate-400">هنوز فاکتوری برای شما صادر نشده است.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.invoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 p-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              فاکتور {inv.invoice_number}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              مبلغ کل: {formatToman(inv.total_amount)}
                            </div>
                          </div>
                          <Chip
                            size="sm"
                            variant="soft"
                            color={inv.status === 'paid' ? 'success' : 'warning'}
                          >
                            {inv.status === 'paid' ? 'پرداخت‌شده' : 'در انتظار پرداخت'}
                          </Chip>
                        </div>
                      ))}
                    </div>
                  )}
                </Card.Content>
              </Card>
            </div>

            {/* Request Callback */}
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <Card.Content className="p-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  <PhoneArrowUpRightIcon className="h-5 w-5 text-blue-600" />
                  <span>درخواست تماس مجدد کارشناس</span>
                </div>

                {callbackSuccess && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircleIcon className="h-4 w-4" />
                    <span>{callbackSuccess}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="موضوع تماس (مثلاً تغییر ساعت نوبت یا پیگیری فاکتور)"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="زمان پیشنهادی تماس (مثلاً امروز ساعت ۱۶)"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <Button
                  variant="primary"
                  isDisabled={!subject.trim()}
                  onPress={handleRequestCallback}
                >
                  ثبت درخواست تماس مجدد
                </Button>
              </Card.Content>
            </Card>
          </>
        )}

        {activeTab === 'appointments' && (
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Card.Content className="p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">تاریخچه کامل نوبت‌ها</h2>
              {historyLoading ? (
                <p className="text-xs text-slate-400">در حال بارگذاری...</p>
              ) : appointments.length === 0 ? (
                <p className="text-xs text-slate-400">هنوز نوبتی برای شما ثبت نشده است.</p>
              ) : (
                <div className="space-y-2.5">
                  {appointments.map((apt) => (
                    <div
                      key={apt.id}
                      data-testid="portal-appointment-row"
                      className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 p-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {apt.service?.name || 'نوبت مشاوره'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(apt.starts_at).toLocaleString('fa-IR')}
                          {apt.staff?.name ? ` · ${apt.staff.name}` : ''}
                        </div>
                      </div>
                      <Chip size="sm" variant="soft" color="accent">
                        {apt.status}
                      </Chip>
                    </div>
                  ))}
                </div>
              )}
            </Card.Content>
          </Card>
        )}

        {activeTab === 'invoices' && (
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Card.Content className="p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">تاریخچه کامل فاکتورها</h2>
              {historyLoading ? (
                <p className="text-xs text-slate-400">در حال بارگذاری...</p>
              ) : invoices.length === 0 ? (
                <p className="text-xs text-slate-400">هنوز فاکتوری برای شما صادر نشده است.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2">شماره فاکتور</th>
                        <th className="px-3 py-2">تاریخ صدور</th>
                        <th className="px-3 py-2">مبلغ کل</th>
                        <th className="px-3 py-2">مانده</th>
                        <th className="px-3 py-2">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {invoices.map((inv) => (
                        <tr key={inv.id} data-testid="portal-invoice-row">
                          <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100">{inv.invoice_number}</td>
                          <td className="px-3 py-2.5 text-slate-500">{new Date(inv.issue_date).toLocaleDateString('fa-IR')}</td>
                          <td className="px-3 py-2.5">{formatToman(inv.total_amount)}</td>
                          <td className="px-3 py-2.5 text-rose-600">{formatToman(inv.remaining_amount)}</td>
                          <td className="px-3 py-2.5">
                            <Chip size="sm" variant="soft" color={inv.status === 'paid' ? 'success' : 'warning'}>
                              {inv.status === 'paid' ? 'پرداخت‌شده' : 'در انتظار پرداخت'}
                            </Chip>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card.Content>
          </Card>
        )}

        {activeTab === 'intake' && (
          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Card.Content className="p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <ClipboardDocumentListIcon className="h-5 w-5 text-blue-600" />
                <span>فرم پذیرش آنلاین بیمار</span>
              </div>

              {intakeSuccess && (
                <div
                  data-testid="portal-intake-success"
                  className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircleIcon className="h-4 w-4" />
                  <span>{intakeSuccess}</span>
                </div>
              )}
              {intakeError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                  {intakeError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <textarea
                  rows={2}
                  placeholder="حساسیت‌ها و آلرژی‌ها"
                  value={intakeAllergies}
                  onChange={(e) => setIntakeAllergies(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
                <textarea
                  rows={2}
                  placeholder="داروهای مصرفی فعلی"
                  value={intakeMedications}
                  onChange={(e) => setIntakeMedications(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
                <textarea
                  rows={2}
                  placeholder="بیماری‌های مزمن / سابقه پزشکی"
                  value={intakeConditions}
                  onChange={(e) => setIntakeConditions(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500 sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="نام تماس اضطراری"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="شماره تماس اضطراری (09xxxxxxxxx)"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={intakeConsent}
                  onChange={(e) => setIntakeConsent(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <span>صحت اطلاعات بالا را تایید می‌کنم و با ذخیره آن در پرونده پزشکی موافقم.</span>
              </label>

              <Button
                variant="primary"
                isDisabled={!intakeConsent || intakeSubmitting}
                onPress={handleSubmitIntake}
              >
                {intakeSubmitting ? 'در حال ثبت...' : 'ثبت فرم پذیرش آنلاین'}
              </Button>
            </Card.Content>
          </Card>
        )}
      </main>
    </div>
  )
}
