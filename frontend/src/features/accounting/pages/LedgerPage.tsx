import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Scale,
  ListChecks,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Badge } from '../../../components/ui/Badge'
import { Modal } from '../../../components/ui/Modal'
import { EmptyState } from '../../../components/ui/EmptyState'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { formatToman } from '../../../lib/currency'
import { formatJalali } from '../../../lib/jalali'
import { toPersianDigits } from '../../../lib/numerals'
import { fa } from '../../../i18n/fa'
import { Select } from '../../../components/ui/Select'

interface LedgerAccount {
  id: number
  code: string
  name: string
  type: string
  normal_balance: 'debit' | 'credit'
  is_active: boolean
}

interface JournalLine {
  id: number
  account_id: number
  debit: string
  credit: string
  description: string | null
  account?: LedgerAccount
}

interface JournalEntry {
  id: number
  entry_number: string
  entry_date: string
  description: string
  reference_type: string | null
  reference_id: number | null
  status: 'posted' | 'reversed'
  reversal_of_id: number | null
  posted_at: string | null
  creator?: { id: number; name: string } | null
  lines: JournalLine[]
}

interface TrialBalanceAccount {
  account_id: number
  code: string
  name: string
  type: string
  normal_balance: 'debit' | 'credit'
  debit_total: number
  credit_total: number
  balance: number
}

interface TrialBalance {
  accounts: TrialBalanceAccount[]
  total_debit: number
  total_credit: number
  balanced: boolean
}

interface PaginatedResponse<T> {
  data: T[]
  current_page: number
  last_page: number
  total: number
}

interface DraftLine {
  code: string
  debit: string
  credit: string
  description: string
}

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  asset: 'دارایی',
  liability: 'بدهی',
  equity: 'سرمایه',
  revenue: 'درآمد',
  expense: 'هزینه',
}

const REFERENCE_LABELS: Record<string, string> = {
  invoice: 'فاکتور',
  invoice_cancel: 'لغو فاکتور',
  payment: 'پرداخت',
  wallet_topup: 'شارژ کیف پول',
  manual: 'سند دستی',
  reversal: 'برگشت سند',
}

const emptyLine = (): DraftLine => ({ code: '', debit: '', credit: '', description: '' })

export const LedgerPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'accounts' | 'entries' | 'trial'>('accounts')
  const [entriesPage, setEntriesPage] = useState(1)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [entryDescription, setEntryDescription] = useState('')
  const [entryDate, setEntryDate] = useState('')
  const [draftLines, setDraftLines] = useState<DraftLine[]>([emptyLine(), emptyLine()])

  const [reverseEntry, setReverseEntry] = useState<JournalEntry | null>(null)
  const [reverseReason, setReverseReason] = useState('')

  const { data: accountsData, isLoading: accountsLoading } = useQuery<LedgerAccount[]>({
    queryKey: ['ledger-accounts'],
    queryFn: async () => {
      const res = await apiClient.get('/accounting/accounts')
      return res.data.data
    },
  })

  const { data: entriesData, isLoading: entriesLoading } = useQuery<PaginatedResponse<JournalEntry>>({
    queryKey: ['ledger-entries', entriesPage],
    queryFn: async () => {
      const res = await apiClient.get(`/accounting/journal-entries?page=${entriesPage}`)
      return res.data
    },
    enabled: activeTab === 'entries',
  })

  const trialParams = new URLSearchParams()
  if (fromDate) trialParams.set('from', fromDate)
  if (toDate) trialParams.set('to', toDate)
  const trialQuery = trialParams.toString()

  const { data: trialData, isLoading: trialLoading } = useQuery<TrialBalance>({
    queryKey: ['ledger-trial-balance', fromDate, toDate],
    queryFn: async () => {
      const res = await apiClient.get(`/accounting/trial-balance${trialQuery ? `?${trialQuery}` : ''}`)
      return res.data
    },
    enabled: activeTab === 'accounts' || activeTab === 'trial',
  })

  const refreshLedger = () => {
    queryClient.invalidateQueries({ queryKey: ['ledger-accounts'] })
    queryClient.invalidateQueries({ queryKey: ['ledger-entries'] })
    queryClient.invalidateQueries({ queryKey: ['ledger-trial-balance'] })
  }

  const createEntryMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/accounting/journal-entries', {
        description: entryDescription,
        entry_date: entryDate || undefined,
        lines: draftLines.map((line) => ({
          code: line.code,
          debit: parseFloat(line.debit) || 0,
          credit: parseFloat(line.credit) || 0,
          description: line.description || undefined,
        })),
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshLedger()
      setEntryModalOpen(false)
      setEntryDescription('')
      setEntryDate('')
      setDraftLines([emptyLine(), emptyLine()])
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.errors?.lines?.[0] ||
          err.response?.data?.errors?.description?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const reverseMutation = useMutation({
    mutationFn: async () => {
      if (!reverseEntry) return
      const res = await apiClient.post(`/accounting/journal-entries/${reverseEntry.id}/reverse`, {
        reason: reverseReason || undefined,
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshLedger()
      setReverseEntry(null)
      setReverseReason('')
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || fa.common.error)
    },
  })

  const accounts = accountsData || []
  const trialAccounts = trialData?.accounts || []
  const trialByCode = new Map(trialAccounts.map((row) => [row.code, row]))
  const entries = entriesData?.data || []
  const accountsList = accounts.length > 0 ? accounts : trialAccounts

  const updateDraftLine = (index: number, patch: Partial<DraftLine>) => {
    setDraftLines((prev) => prev.map((line, idx) => (idx === index ? { ...line, ...patch } : line)))
  }

  const draftDebitTotal = draftLines.reduce((sum, line) => sum + (parseFloat(line.debit) || 0), 0)
  const draftCreditTotal = draftLines.reduce((sum, line) => sum + (parseFloat(line.credit) || 0), 0)
  const draftBalanced = Math.abs(draftDebitTotal - draftCreditTotal) < 0.001 && draftDebitTotal > 0

  const openEntryModal = () => {
    setErrorMsg(null)
    setEntryDescription('')
    setEntryDate('')
    setDraftLines([emptyLine(), emptyLine()])
    setEntryModalOpen(true)
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">
            دفتر کل دوطرفه
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            حساب‌ها، اسناد حسابداری، ثبت سند دستی، برگشت سند و تراز آزمایشی
          </p>
        </div>

        <Button size="md" icon={<Plus className="h-4 w-4" />} onClick={openEntryModal}>
          ثبت سند دستی
        </Button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className={`flex items-center gap-2 pb-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'accounts'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>حساب‌ها</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('entries')}
          className={`flex items-center gap-2 pb-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'entries'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <ListChecks className="h-4 w-4" />
          <span>اسناد حسابداری</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('trial')}
          className={`flex items-center gap-2 pb-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'trial'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Scale className="h-4 w-4" />
          <span>تراز آزمایشی</span>
        </button>
      </div>

      {activeTab === 'accounts' && (
        <Card className="p-0 overflow-hidden">
          {accountsLoading ? (
            <div className="p-12 text-center text-xs text-slate-400">{fa.common.loading}</div>
          ) : accountsList.length === 0 ? (
            <div className="p-8">
              <EmptyState title="حسابی در دفتر کل تعریف نشده است" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3.5">کد حساب</th>
                    <th className="px-4 py-3.5">نام حساب</th>
                    <th className="px-4 py-3.5">نوع</th>
                    <th className="px-4 py-3.5">ماهیت</th>
                    <th className="px-4 py-3.5">جمع بدهکار</th>
                    <th className="px-4 py-3.5">جمع بستانکار</th>
                    <th className="px-4 py-3.5">مانده</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {accountsList.map((account) => {
                    const row = trialByCode.get(account.code)
                    return (
                      <tr
                        key={account.code}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="px-4 py-3.5 font-mono font-bold text-blue-600">
                          {toPersianDigits(account.code)}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                          {account.name}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {ACCOUNT_TYPE_LABELS[account.type] || account.type}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={account.normal_balance === 'debit' ? 'primary' : 'success'}>
                            {account.normal_balance === 'debit' ? 'بدهکار' : 'بستانکار'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-rose-600 font-bold">
                          {row ? formatToman(row.debit_total) : '-'}
                        </td>
                        <td className="px-4 py-3.5 text-emerald-600 font-bold">
                          {row ? formatToman(row.credit_total) : '-'}
                        </td>
                        <td className="px-4 py-3.5 font-black text-slate-900 dark:text-slate-100">
                          {row ? formatToman(row.balance) : '-'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'entries' && (
        <div className="space-y-4">
          {entriesLoading ? (
            <Card className="p-12 text-center text-xs text-slate-400">
              {fa.common.loading}
            </Card>
          ) : entries.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                title="هنوز سند حسابداری ثبت نشده است"
                actionLabel="ثبت سند دستی"
                onAction={openEntryModal}
              />
            </Card>
          ) : (
            <>
              {entries.map((entry) => (
                <Card key={entry.id} className="p-0 overflow-hidden">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-black text-blue-600">
                        {entry.entry_number}
                      </span>
                      <Badge variant={entry.status === 'reversed' ? 'warning' : 'success'}>
                        {entry.status === 'reversed' ? 'برگشت‌خورده' : 'ثبت‌شده'}
                      </Badge>
                      {entry.reference_type && (
                        <Badge variant="primary">
                          {REFERENCE_LABELS[entry.reference_type] || entry.reference_type}
                          {entry.reference_id ? ` #${toPersianDigits(entry.reference_id)}` : ''}
                        </Badge>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {formatJalali(entry.entry_date)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {entry.status !== 'reversed' && !entry.reversal_of_id && (
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<RotateCcw className="h-3.5 w-3.5 text-amber-600" />}
                          onClick={() => {
                            setReverseEntry(entry)
                            setReverseReason('')
                            setErrorMsg(null)
                          }}
                        >
                          برگشت سند
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {entry.description}
                    {entry.creator?.name && (
                      <span className="mr-2 text-[11px] font-normal text-slate-400">
                        — ثبت توسط {entry.creator.name}
                      </span>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-y border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                        <tr>
                          <th className="px-4 py-2.5">حساب</th>
                          <th className="px-4 py-2.5">شرح ردیف</th>
                          <th className="px-4 py-2.5">بدهکار</th>
                          <th className="px-4 py-2.5">بستانکار</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {entry.lines.map((line) => (
                          <tr key={line.id}>
                            <td className="px-4 py-2.5">
                              <span className="font-mono text-blue-600 ml-1.5">
                                {line.account?.code}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {line.account?.name}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-500">
                              {line.description || '-'}
                            </td>
                            <td className="px-4 py-2.5 text-rose-600 font-bold">
                              {Number(line.debit) > 0 ? formatToman(line.debit) : '-'}
                            </td>
                            <td className="px-4 py-2.5 text-emerald-600 font-bold">
                              {Number(line.credit) > 0 ? formatToman(line.credit) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))}

              <Card className="p-0 overflow-hidden">
                <PaginationBar
                  currentPage={entriesData?.current_page ?? entriesPage}
                  lastPage={entriesData?.last_page ?? 1}
                  total={entriesData?.total}
                  onPageChange={setEntriesPage}
                />
              </Card>
            </>
          )}
        </div>
      )}

      {activeTab === 'trial' && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <Input
                label="از تاریخ"
                type="date"
                dir="ltr"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <Input
                label="تا تاریخ"
                type="date"
                dir="ltr"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setFromDate('')
                    setToDate('')
                  }}
                >
                  پاک کردن فیلتر
                </Button>
              </div>
            </div>
          </Card>

          {trialLoading ? (
            <Card className="p-12 text-center text-xs text-slate-400">
              {fa.common.loading}
            </Card>
          ) : !trialData ? (
            <Card className="p-8">
              <EmptyState title="تراز آزمایشی در دسترس نیست" />
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="p-4">
                  <div className="text-[11px] font-bold text-slate-400">جمع بدهکار</div>
                  <div className="mt-1 text-lg font-black text-rose-600">
                    {formatToman(trialData.total_debit)}
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="text-[11px] font-bold text-slate-400">جمع بستانکار</div>
                  <div className="mt-1 text-lg font-black text-emerald-600">
                    {formatToman(trialData.total_credit)}
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="text-[11px] font-bold text-slate-400">وضعیت توازن</div>
                  <div className="mt-1 flex items-center gap-2">
                    {trialData.balanced ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <span className="text-sm font-black text-emerald-600">متوازن</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-5 w-5 text-rose-600" />
                        <span className="text-sm font-black text-rose-600">نامتوازن</span>
                      </>
                    )}
                  </div>
                </Card>
              </div>

              <Card className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="px-4 py-3.5">کد حساب</th>
                        <th className="px-4 py-3.5">نام حساب</th>
                        <th className="px-4 py-3.5">نوع</th>
                        <th className="px-4 py-3.5">جمع بدهکار</th>
                        <th className="px-4 py-3.5">جمع بستانکار</th>
                        <th className="px-4 py-3.5">مانده</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {trialData.accounts.map((row) => (
                        <tr
                          key={row.account_id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="px-4 py-3.5 font-mono font-bold text-blue-600">
                            {toPersianDigits(row.code)}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                            {row.name}
                          </td>
                          <td className="px-4 py-3.5 text-slate-500">
                            {ACCOUNT_TYPE_LABELS[row.type] || row.type}
                          </td>
                          <td className="px-4 py-3.5 text-rose-600 font-bold">
                            {formatToman(row.debit_total)}
                          </td>
                          <td className="px-4 py-3.5 text-emerald-600 font-bold">
                            {formatToman(row.credit_total)}
                          </td>
                          <td className="px-4 py-3.5 font-black text-slate-900 dark:text-slate-100">
                            {formatToman(row.balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 font-black text-xs">
                      <tr>
                        <td colSpan={3} className="px-4 py-3.5 text-slate-700 dark:text-slate-200">
                          جمع کل
                        </td>
                        <td className="px-4 py-3.5 text-rose-600">
                          {formatToman(trialData.total_debit)}
                        </td>
                        <td className="px-4 py-3.5 text-emerald-600">
                          {formatToman(trialData.total_credit)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">—</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Manual Journal Entry Modal */}
      <Modal
        isOpen={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title="ثبت سند دستی"
        description="حداقل دو ردیف وارد کنید؛ جمع بدهکار و بستانکار باید برابر باشد."
        maxWidth="xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setErrorMsg(null)
            createEntryMutation.mutate()
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="شرح سند"
                value={entryDescription}
                onChange={(e) => setEntryDescription(e.target.value)}
                required
              />
            </div>
            <Input
              label="تاریخ سند (اختیاری)"
              type="date"
              dir="ltr"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                ردیف‌های سند
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setDraftLines((prev) => [...prev, emptyLine()])}
              >
                افزودن ردیف
              </Button>
            </div>

            {draftLines.map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    حساب
                  </label>
                  <Select
                    value={line.code}
                    onChange={(e) => updateDraftLine(idx, { code: e.target.value })}
                    required
                    className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">انتخاب حساب...</option>
                    {accounts.map((account) => (
                      <option key={account.code} value={account.code}>
                        {account.code} — {account.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="بدهکار (تومان)"
                    type="number"
                    dir="ltr"
                    min="0"
                    value={line.debit}
                    onChange={(e) => updateDraftLine(idx, { debit: e.target.value, credit: '' })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="بستانکار (تومان)"
                    type="number"
                    dir="ltr"
                    min="0"
                    value={line.credit}
                    onChange={(e) => updateDraftLine(idx, { credit: e.target.value, debit: '' })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label="شرح ردیف"
                    value={line.description}
                    onChange={(e) => updateDraftLine(idx, { description: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={draftLines.length <= 2}
                    onClick={() => setDraftLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs font-bold">
            <span className="text-rose-600">جمع بدهکار: {formatToman(draftDebitTotal)}</span>
            <span className="text-emerald-600">جمع بستانکار: {formatToman(draftCreditTotal)}</span>
            <span className={draftBalanced ? 'text-emerald-600' : 'text-amber-600'}>
              {draftBalanced ? 'سند متوازن است' : 'سند هنوز متوازن نیست'}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setEntryModalOpen(false)}>
              {fa.common.cancel}
            </Button>
            <Button
              type="submit"
              isLoading={createEntryMutation.isPending}
              disabled={!draftBalanced}
            >
              ثبت سند
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reverse Entry Modal */}
      <Modal
        isOpen={!!reverseEntry}
        onClose={() => setReverseEntry(null)}
        title={`برگشت سند ${reverseEntry?.entry_number || ''}`}
        description="سند برگشتی با جابه‌جایی بدهکار و بستانکار ثبت می‌شود و سند اصلی برگشت‌خورده علامت می‌خورد."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            reverseMutation.mutate()
          }}
          className="space-y-4"
        >
          <Input
            label="دلیل برگشت (اختیاری)"
            value={reverseReason}
            onChange={(e) => setReverseReason(e.target.value)}
            placeholder="مثلاً اصلاح اشتباه ثبت"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setReverseEntry(null)}>
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={reverseMutation.isPending}>
              ثبت سند برگشتی
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
