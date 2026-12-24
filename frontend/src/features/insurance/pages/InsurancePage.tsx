import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheckIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Badge } from '../../../components/ui/Badge'
import { formatToman } from '../../../lib/currency'
import { toPersianDigits } from '../../../lib/numerals'
import { Select } from '../../../components/ui/Select'

interface Insurance {
  id: number
  name: string
  code: string
  coverage_percent: number | string
  max_coverage_amount: number | string
  is_active: boolean
}

interface ContactOption {
  id: number
  first_name: string
  last_name?: string | null
  phone_primary: string
}

interface InvoiceOption {
  id: number
  invoice_number: string
  total_amount: number | string
  paid_amount: number | string
  remaining_amount: number | string
}

interface ApiError {
  response?: {
    data?: { message?: string; errors?: Record<string, string[]> }
  }
}

export const InsurancePage: React.FC = () => {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [coveragePercent, setCoveragePercent] = useState('')
  const [maxCoverage, setMaxCoverage] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [policyContactId, setPolicyContactId] = useState('')
  const [policyInsuranceId, setPolicyInsuranceId] = useState('')
  const [policyNumber, setPolicyNumber] = useState('')

  const [invoiceId, setInvoiceId] = useState('')
  const [invoiceInsuranceId, setInvoiceInsuranceId] = useState('')
  const [applyResult, setApplyResult] = useState<{ coverage: string; remaining: string; invoiceNumber: string } | null>(null)

  const { data: insurancesData, isLoading: insurancesLoading } = useQuery<{ data: Insurance[] }>({
    queryKey: ['insurances'],
    queryFn: async () => (await apiClient.get('/insurances')).data,
  })

  const { data: contactsData } = useQuery<{ data: ContactOption[] }>({
    queryKey: ['insurance-contacts'],
    queryFn: async () => (await apiClient.get('/contacts?per_page=100')).data,
  })

  const { data: invoicesData } = useQuery<{ data: InvoiceOption[] }>({
    queryKey: ['insurance-invoices'],
    queryFn: async () => (await apiClient.get('/invoices?per_page=100')).data,
  })

  const insurances = insurancesData?.data ?? []
  const contacts = contactsData?.data ?? []
  const invoices = invoicesData?.data ?? []

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/insurances', {
        name,
        code,
        coverage_percent: Number(coveragePercent),
        max_coverage_amount: Number(maxCoverage || 0),
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurances'] })
      setFeedback('بیمه جدید ثبت شد.')
      setError(null)
      setName('')
      setCode('')
      setCoveragePercent('')
      setMaxCoverage('')
    },
    onError: (err: unknown) => {
      const apiError = err as ApiError
      setError(
        apiError.response?.data?.errors?.code?.[0] ||
          apiError.response?.data?.message ||
          'ثبت بیمه ناموفق بود.'
      )
      setFeedback(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => (await apiClient.delete(`/insurances/${id}`)).data,
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['insurances'] })
      setFeedback(res.message || 'بیمه حذف شد.')
      setError(null)
    },
  })

  const attachMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/contacts/${policyContactId}/insurance`, {
        insurance_id: Number(policyInsuranceId),
        policy_number: policyNumber || null,
      })
      return res.data
    },
    onSuccess: () => {
      setFeedback('بیمه‌نامه برای مشتری ثبت شد.')
      setError(null)
      setPolicyNumber('')
    },
    onError: (err: unknown) => {
      const apiError = err as ApiError
      setError(apiError.response?.data?.message || 'ثبت بیمه‌نامه ناموفق بود.')
      setFeedback(null)
    },
  })

  const applyMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/invoices/${invoiceId}/apply-insurance`, {
        insurance_id: Number(invoiceInsuranceId),
      })
      return res.data
    },
    onSuccess: (res: { data: { insurance_coverage_amount: string; remaining_amount: string; invoice_number?: string } }) => {
      const inv = invoices.find((item) => String(item.id) === invoiceId)
      setApplyResult({
        coverage: res.data.insurance_coverage_amount,
        remaining: res.data.remaining_amount,
        invoiceNumber: inv?.invoice_number || `#${invoiceId}`,
      })
      setFeedback('سهم بیمه روی فاکتور اعمال شد.')
      setError(null)
      queryClient.invalidateQueries({ queryKey: ['insurance-invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoices-list'] })
    },
    onError: (err: unknown) => {
      const apiError = err as ApiError
      setError(apiError.response?.data?.message || 'اعمال سهم بیمه ناموفق بود.')
      setFeedback(null)
      setApplyResult(null)
    },
  })

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">مدیریت بیمه‌ها و سهم بیمه فاکتورها</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          تعریف سازمان‌های بیمه‌گر، ثبت بیمه‌نامه مشتری و اعمال سقف پوشش روی فاکتور
        </p>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-slate-100">
            <ShieldCheckIcon className="h-4 w-4 text-blue-600" />
            <span>تعریف بیمه جدید</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="نام بیمه" value={name} onChange={(e) => setName(e.target.value)} placeholder="بیمه تکمیلی" />
            <Input label="کد بیمه" value={code} onChange={(e) => setCode(e.target.value)} placeholder="complementary" dir="ltr" />
            <Input
              label="درصد پوشش"
              type="number"
              min={0}
              max={100}
              dir="ltr"
              value={coveragePercent}
              onChange={(e) => setCoveragePercent(e.target.value)}
              placeholder="70"
            />
            <Input
              label="سقف پوشش (تومان)"
              type="number"
              min={0}
              dir="ltr"
              value={maxCoverage}
              onChange={(e) => setMaxCoverage(e.target.value)}
              placeholder="500000"
            />
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              isLoading={createMutation.isPending}
              disabled={!name.trim() || !code.trim() || coveragePercent === ''}
              onClick={() => createMutation.mutate()}
              icon={<PlusIcon className="h-3.5 w-3.5" />}
            >
              ثبت بیمه
            </Button>
          </div>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-black text-slate-900 dark:text-slate-100">
            بیمه‌های ثبت‌شده
          </div>
          {insurancesLoading ? (
            <div className="p-8 text-center text-xs text-slate-400">در حال بارگذاری...</div>
          ) : insurances.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">هنوز بیمه‌ای ثبت نشده است.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">نام / کد</th>
                    <th className="px-4 py-3">درصد پوشش</th>
                    <th className="px-4 py-3">سقف پوشش</th>
                    <th className="px-4 py-3">وضعیت</th>
                    <th className="px-4 py-3 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {insurances.map((insurance) => (
                    <tr key={insurance.id} data-testid="insurance-row">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{insurance.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{insurance.code}</div>
                      </td>
                      <td className="px-4 py-3 font-bold">{toPersianDigits(Number(insurance.coverage_percent))}٪</td>
                      <td className="px-4 py-3">{Number(insurance.max_coverage_amount) > 0 ? formatToman(insurance.max_coverage_amount) : 'بدون سقف'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={insurance.is_active ? 'success' : 'neutral'}>
                          {insurance.is_active ? 'فعال' : 'غیرفعال'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<TrashIcon className="h-3.5 w-3.5 text-rose-600" />}
                          onClick={() => deleteMutation.mutate(insurance.id)}
                        >
                          حذف
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="text-xs font-black text-slate-900 dark:text-slate-100">ثبت بیمه‌نامه برای مشتری</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">مشتری</label>
              <Select
                value={policyContactId}
                onChange={(e) => setPolicyContactId(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-300 bg-white px-3 text-xs dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
              >
                <option value="">انتخاب مشتری...</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.first_name} {contact.last_name || ''} — {contact.phone_primary}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">بیمه</label>
              <Select
                value={policyInsuranceId}
                onChange={(e) => setPolicyInsuranceId(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-300 bg-white px-3 text-xs dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
              >
                <option value="">انتخاب بیمه...</option>
                {insurances.map((insurance) => (
                  <option key={insurance.id} value={insurance.id}>{insurance.name}</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Input
                label="شماره بیمه‌نامه (اختیاری)"
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value)}
                placeholder="POL-001"
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              isLoading={attachMutation.isPending}
              disabled={!policyContactId || !policyInsuranceId}
              onClick={() => attachMutation.mutate()}
            >
              ثبت بیمه‌نامه مشتری
            </Button>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="text-xs font-black text-slate-900 dark:text-slate-100">اعمال سهم بیمه روی فاکتور</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">فاکتور</label>
              <Select
                value={invoiceId}
                onChange={(e) => setInvoiceId(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-300 bg-white px-3 text-xs dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
              >
                <option value="">انتخاب فاکتور...</option>
                {invoices.map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>
                    {invoice.invoice_number} — مانده: {formatToman(invoice.remaining_amount)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">بیمه</label>
              <Select
                value={invoiceInsuranceId}
                onChange={(e) => setInvoiceInsuranceId(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">انتخاب بیمه...</option>
                {insurances.map((insurance) => (
                  <option key={insurance.id} value={insurance.id}>{insurance.name}</option>
                ))}
              </Select>
            </div>
          </div>

          {applyResult && (
            <div
              data-testid="insurance-apply-result"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300 space-y-1"
            >
              <div className="font-bold">نتیجه اعمال بیمه روی فاکتور {applyResult.invoiceNumber}</div>
              <div>سهم بیمه: {formatToman(applyResult.coverage)}</div>
              <div>مانده قابل پرداخت مشتری: {formatToman(applyResult.remaining)}</div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              size="sm"
              isLoading={applyMutation.isPending}
              disabled={!invoiceId || !invoiceInsuranceId}
              onClick={() => applyMutation.mutate()}
            >
              اعمال سهم بیمه
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
