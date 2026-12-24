import React, { useState } from 'react'
import {
  Receipt,
  Plus,
  Printer,
  CreditCard,
  Send,
  BookOpen,
  Wallet,
  Trash2,
  RotateCcw,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Badge } from '../../../components/ui/Badge'
import { Modal } from '../../../components/ui/Modal'
import { EmptyState } from '../../../components/ui/EmptyState'
import { TomanAmountInput } from '../../../components/vibefarsi/TomanAmountInput'
import { InvoiceReceiptPrinter } from '../../../components/billing/InvoiceReceiptPrinter'
import { InvoicePdfPreviewModal } from '../../../components/billing/InvoicePdfPreviewModal'
import { InvoicePdfSettingsStudio } from '../../../components/billing/InvoicePdfSettingsStudio'
import { toPersianDigits } from '../../../lib/numerals'
import { formatToman } from '../../../lib/currency'
import { formatJalali } from '../../../lib/jalali'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { fa } from '../../../i18n/fa'
import { ModuleSettingsDrawer } from '../../../components/settings/ModuleSettingsDrawer'
import type {
  Invoice,
  AccountingLogEntry,
  Contact,
  PaginatedResponse,
} from '../../../types'
import { Select } from '../../../components/ui/Select'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'

interface CreditNoteItem {
  id: number
  credit_note_number: string | null
  invoice_id: number
  contact_id: number
  amount: number | string
  reason: string | null
  status: string
  refund_method: 'wallet' | 'cash'
  refunded_at: string | null
  created_at: string
  invoice?: { id: number; invoice_number: string } | null
  contact?: { id: number; first_name: string; last_name?: string | null; phone_primary?: string } | null
}

export const InvoicesPage: React.FC = () => {
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<'invoices' | 'accounting' | 'credit_notes' | 'pdf_studio'>('invoices')
  const [page, setPage] = useState(1)
  const [creditPage, setCreditPage] = useState(1)
  const [refundInvoice, setRefundInvoice] = useState<Invoice | null>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [refundMethod, setRefundMethod] = useState<'wallet' | 'cash'>('wallet')
  const [createOpen, setCreateOpen] = useState(false)
  const [walletOpen, setWalletOpen] = useState(false)
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null)
  const [receiptInvoiceId, setReceiptInvoiceId] = useState<number | null>(null)
  const [pdfPreviewInvoiceId, setPdfPreviewInvoiceId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // New Invoice form state
  const [selectedContactId, setSelectedContactId] = useState('')
  const [invoiceNotes, setInvoiceNotes] = useState('')
  const [items, setItems] = useState([
    { name: 'مشاوره تخصصی و خدمات', quantity: 1, unit_price: 850000, discount_percent: 0, tax_percent: 9 },
  ])

  // Record Payment form state
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState<'card' | 'cash' | 'credit' | 'gateway' | 'cheque'>('card')
  const [chequeNumber, setChequeNumber] = useState('')
  const [bankName, setBankName] = useState('بانک ملت')

  // Wallet Topup form state
  const [walletContactId, setWalletContactId] = useState('')
  const [walletAmount, setWalletAmount] = useState('1000000')

  const { data: invoicesData, isLoading } = useQuery<PaginatedResponse<Invoice>>({
    queryKey: ['invoices-list', page],
    queryFn: async () => {
      const res = await apiClient.get(`/invoices?page=${page}`)
      return res.data
    },
  })

  const { data: accountingData } = useQuery<PaginatedResponse<AccountingLogEntry>>({
    queryKey: ['accounting-logs'],
    queryFn: async () => {
      const res = await apiClient.get('/accounting-logs')
      return res.data
    },
    enabled: activeTab === 'accounting',
  })

  const { data: creditNotesData } = useQuery<PaginatedResponse<CreditNoteItem>>({
    queryKey: ['credit-notes', creditPage],
    queryFn: async () => {
      const res = await apiClient.get(`/credit-notes?page=${creditPage}`)
      return res.data
    },
    enabled: activeTab === 'credit_notes',
  })

  const { data: contactsData } = useQuery<PaginatedResponse<Contact>>({
    queryKey: ['contacts-select'],
    queryFn: async () => {
      const res = await apiClient.get('/contacts?per_page=100')
      return res.data
    },
  })

  const refreshBilling = () => {
    queryClient.invalidateQueries({ queryKey: ['invoices-list'] })
    queryClient.invalidateQueries({ queryKey: ['accounting-logs'] })
    queryClient.invalidateQueries({ queryKey: ['credit-notes'] })
    queryClient.invalidateQueries({ queryKey: ['ledger-trial-balance'] })
    queryClient.invalidateQueries({ queryKey: ['contacts-select'] })
    queryClient.invalidateQueries({ queryKey: ['contacts'] })
  }

  const createInvoiceMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await apiClient.post('/invoices', payload)
      return res.data
    },
    onSuccess: (res) => {
      refreshBilling()
      setCreateOpen(false)
      setFeedback(res.message)
      setReceiptInvoiceId(res.invoice.id)
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || fa.common.error)
    },
  })

  const paymentMutation = useMutation({
    mutationFn: async () => {
      if (!paymentInvoice) return
      const res = await apiClient.post(`/invoices/${paymentInvoice.id}/payment`, {
        amount: parseFloat(payAmount),
        method: payMethod,
        cheque_number: payMethod === 'cheque' ? chequeNumber : undefined,
        bank_name: payMethod === 'cheque' ? bankName : undefined,
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshBilling()
      setPaymentInvoice(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.errors?.amount?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const sendSmsMutation = useMutation({
    mutationFn: async (invoiceId: number) => {
      const res = await apiClient.post(`/invoices/${invoiceId}/send`)
      return res.data
    },
    onSuccess: (res) => {
      setFeedback(res.message)
      refreshBilling()
    },
  })

  const refundMutation = useMutation({
    mutationFn: async () => {
      if (!refundInvoice) return
      const res = await apiClient.post(`/invoices/${refundInvoice.id}/credit-notes`, {
        amount: parseFloat(refundAmount),
        reason: refundReason || null,
        refund_method: refundMethod,
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshBilling()
      setRefundInvoice(null)
      setRefundAmount('')
      setRefundReason('')
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.errors?.amount?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const topupMutation = useMutation({
    mutationFn: async () => {
      const targetId = walletContactId || String(contactsData?.data?.[0]?.id || '')
      const res = await apiClient.post(`/contacts/${targetId}/wallet/topup`, {
        amount: parseFloat(walletAmount),
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshBilling()
      setWalletOpen(false)
      setFeedback(res.message)
    },
  })

  const handleAddItemRow = () => {
    setItems([
      ...items,
      { name: '', quantity: 1, unit_price: 0, discount_percent: 0, tax_percent: 9 },
    ])
  }

  const handleRemoveItemRow = (index: number) => {
    if (items.length <= 1) return
    setItems(items.filter((_, idx) => idx !== index))
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    const targetContactId = selectedContactId || String(contactsData?.data?.[0]?.id || '')
    if (!targetContactId) return

    createInvoiceMutation.mutate({
      contact_id: parseInt(targetContactId),
      type: 'service',
      notes: invoiceNotes || null,
      items,
    })
  }

  const invoices = invoicesData?.data || []
  const logs = accountingData?.data || []
  const creditNotes = creditNotesData?.data || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">
            {fa.billing.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {fa.billing.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="md"
            icon={<Wallet className="h-4 w-4 text-emerald-600" />}
            onClick={() => setWalletOpen(true)}
          >
            {fa.billing.topupWallet}
          </Button>
          <Button
            size="md"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setErrorMsg(null)
              setCreateOpen(true)
            }}
          >
            {fa.billing.createInvoice}
          </Button>
          <ModuleSettingsDrawer module="billing" buttonLabel="تنظیمات فاکتور" />
        </div>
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

      {/* Tabs */}
      <LiquidTabBar
        layoutId="billing-tabs"
        activeId={activeTab}
        onChange={(id) =>
          setActiveTab(id as 'invoices' | 'accounting' | 'credit_notes' | 'pdf_studio')
        }
        items={[
          { id: 'invoices', label: fa.billing.tabInvoices, icon: <Receipt className="h-4 w-4" /> },
          { id: 'accounting', label: fa.billing.tabAccounting, icon: <BookOpen className="h-4 w-4" /> },
          {
            id: 'credit_notes',
            label: 'اعتبارنامه‌ها و بازپرداخت‌ها',
            icon: <RotateCcw className="h-4 w-4" />,
          },
          {
            id: 'pdf_studio',
            label: 'تنظیمات قالب PDF و هویت شرکت',
            icon: <Printer className="h-4 w-4" />,
          },
        ]}
      />

      {activeTab === 'pdf_studio' && (
        <Card className="p-6">
          <InvoicePdfSettingsStudio />
        </Card>
      )}

      {/* Tab 1: Invoices Table */}
      {activeTab === 'invoices' && (
        <Card className="p-0 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-slate-400">
              {fa.common.loading}
            </div>
          ) : invoices.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="فاکتوری صادر نشده است"
                actionLabel={fa.billing.createInvoice}
                onAction={() => setCreateOpen(true)}
              />
            </div>
          ) : (
            <>
              <div className="space-y-3 p-3 md:hidden">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    data-testid="invoice-mobile-card"
                    className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-[#181A1C]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#6D5CE7] dark:text-[#C4BAFF]">
                        {inv.invoice_number}
                      </span>
                      {inv.status === 'paid' ? (
                        <Badge variant="success">{fa.billing.statusPaid}</Badge>
                      ) : inv.status === 'partial' ? (
                        <Badge variant="warning">{fa.billing.statusPartial}</Badge>
                      ) : (
                        <Badge variant="primary">{fa.billing.statusSent}</Badge>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-black text-slate-900 dark:text-slate-100">
                          {inv.contact?.first_name} {inv.contact?.last_name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {formatJalali(inv.issue_date)}
                          {inv.contact?.phone_primary
                            ? ` • ${toPersianDigits(inv.contact.phone_primary)}`
                            : ''}
                        </div>
                      </div>
                      <div className="text-left font-black text-slate-900 dark:text-slate-100">
                        {formatToman(inv.total_amount)}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-xl bg-white px-2.5 py-2 dark:bg-[#1E2022]">
                        <span className="block text-slate-400">پرداخت‌شده</span>
                        <span className="font-bold text-emerald-600">{formatToman(inv.paid_amount)}</span>
                      </div>
                      <div className="rounded-xl bg-white px-2.5 py-2 dark:bg-[#1E2022]">
                        <span className="block text-slate-400">مانده</span>
                        <span className="font-bold text-rose-500">{formatToman(inv.remaining_amount)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setReceiptInvoiceId(inv.id)}
                      >
                        {fa.billing.printReceipt}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setPdfPreviewInvoiceId(inv.id)}>
                        PDF
                      </Button>
                      {Number(inv.remaining_amount) > 0 && (
                        <Button
                          size="sm"
                          icon={<CreditCard className="h-3.5 w-3.5" />}
                          onClick={() => {
                            setPaymentInvoice(inv)
                            setPayAmount(String(inv.remaining_amount))
                          }}
                        >
                          {fa.billing.recordPayment}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3.5">{fa.billing.invoiceNumber}</th>
                    <th className="px-4 py-3.5">{fa.billing.customer}</th>
                    <th className="px-4 py-3.5">{fa.billing.issueDate}</th>
                    <th className="px-4 py-3.5">{fa.billing.totalAmount}</th>
                    <th className="px-4 py-3.5">{fa.billing.paidAmount}</th>
                    <th className="px-4 py-3.5">{fa.billing.remainingAmount}</th>
                    <th className="px-4 py-3.5">وضعیت</th>
                    <th className="px-4 py-3.5 text-center">عملیات و چاپ رسید</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {invoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono font-bold text-blue-600">
                        {inv.invoice_number}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {inv.contact?.first_name} {inv.contact?.last_name}
                        </div>
                        {inv.contact?.phone_primary && (
                          <div className="text-[11px] font-mono text-slate-400">
                            {toPersianDigits(inv.contact.phone_primary)}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-slate-500">
                        {formatJalali(inv.issue_date)}
                      </td>

                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                        {formatToman(inv.total_amount)}
                      </td>

                      <td className="px-4 py-3.5 text-emerald-600 font-bold">
                        {formatToman(inv.paid_amount)}
                      </td>

                      <td className="px-4 py-3.5 text-rose-600 font-bold">
                        {formatToman(inv.remaining_amount)}
                      </td>

                      <td className="px-4 py-3.5">
                        {inv.status === 'paid' ? (
                          <Badge variant="success">{fa.billing.statusPaid}</Badge>
                        ) : inv.status === 'partial' ? (
                          <Badge variant="warning">{fa.billing.statusPartial}</Badge>
                        ) : (
                          <Badge variant="primary">{fa.billing.statusSent}</Badge>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Printer className="h-3.5 w-3.5 text-blue-600" />}
                            onClick={() => setReceiptInvoiceId(inv.id)}
                          >
                            {fa.billing.printReceipt}
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPdfPreviewInvoiceId(inv.id)}
                          >
                            پیش‌نمایش / PDF
                          </Button>

                          {Number(inv.remaining_amount) > 0 && (
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              icon={<CreditCard className="h-3.5 w-3.5" />}
                              onClick={() => {
                                setPaymentInvoice(inv)
                                setPayAmount(String(inv.remaining_amount))
                              }}
                            >
                              {fa.billing.recordPayment}
                            </Button>
                          )}

                          {Number(inv.paid_amount) > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              title="صدور اعتبارنامه / بازپرداخت مبلغ پرداخت‌شده"
                              icon={<RotateCcw className="h-3.5 w-3.5 text-amber-600" />}
                              onClick={() => {
                                setRefundInvoice(inv)
                                setRefundAmount('')
                                setRefundReason('')
                                setRefundMethod('wallet')
                                setErrorMsg(null)
                              }}
                            >
                              بازپرداخت
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            title={fa.billing.sendSmsInvoice}
                            icon={<Send className="h-3.5 w-3.5 text-slate-500" />}
                            onClick={() => sendSmsMutation.mutate(inv.id)}
                          >
                            پیامک
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar
                currentPage={invoicesData?.current_page ?? page}
                lastPage={invoicesData?.last_page ?? 1}
                total={invoicesData?.total}
                onPageChange={setPage}
              />
              </div>
              <div className="p-3 md:hidden">
                <PaginationBar
                  currentPage={invoicesData?.current_page ?? page}
                  lastPage={invoicesData?.last_page ?? 1}
                  total={invoicesData?.total}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
        </Card>
      )}

      {/* Tab 2: Accounting Logs Ledger */}
      {activeTab === 'accounting' && (
        <Card className="p-0 overflow-hidden">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              هنوز سند حسابداری در دفتر روزنامه ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3.5">شناسه سند</th>
                    <th className="px-4 py-3.5">مشتری</th>
                    <th className="px-4 py-3.5">شرح تراکنش</th>
                    <th className="px-4 py-3.5">بدهکار (Debit)</th>
                    <th className="px-4 py-3.5">بستانکار (Credit)</th>
                    <th className="px-4 py-3.5">مانده بدهی پس از سند</th>
                    <th className="px-4 py-3.5">زمان ثبت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3.5 font-mono text-slate-400">
                        #{toPersianDigits(log.id)}
                      </td>
                      <td className="px-4 py-3.5 font-bold">
                        {log.contact?.first_name} {log.contact?.last_name}
                      </td>
                      <td className="px-4 py-3.5">{log.description}</td>
                      <td className="px-4 py-3.5 text-rose-600 font-bold">
                        {Number(log.debit) > 0 ? formatToman(log.debit) : '-'}
                      </td>
                      <td className="px-4 py-3.5 text-emerald-600 font-bold">
                        {Number(log.credit) > 0 ? formatToman(log.credit) : '-'}
                      </td>
                      <td className="px-4 py-3.5 font-bold">
                        {formatToman(log.balance_after)}
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-slate-400">
                        {formatJalali(log.created_at, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar
                currentPage={invoicesData?.current_page ?? page}
                lastPage={invoicesData?.last_page ?? 1}
                total={invoicesData?.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Credit Notes & Refunds */}
      {activeTab === 'credit_notes' && (
        <Card className="p-0 overflow-hidden">
          {creditNotes.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              هنوز اعتبارنامه یا بازپرداختی ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3.5">شماره اعتبارنامه</th>
                    <th className="px-4 py-3.5">فاکتور</th>
                    <th className="px-4 py-3.5">مشتری</th>
                    <th className="px-4 py-3.5">مبلغ</th>
                    <th className="px-4 py-3.5">روش بازپرداخت</th>
                    <th className="px-4 py-3.5">دلیل</th>
                    <th className="px-4 py-3.5">تاریخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {creditNotes.map((note) => (
                    <tr
                      key={note.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono font-bold text-blue-600">
                        {note.credit_note_number || `#${toPersianDigits(note.id)}`}
                      </td>
                      <td className="px-4 py-3.5 font-bold">
                        {note.invoice?.invoice_number || '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        {note.contact?.first_name} {note.contact?.last_name}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-amber-600">
                        {formatToman(note.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={note.refund_method === 'cash' ? 'warning' : 'primary'}>
                          {note.refund_method === 'cash' ? 'بازپرداخت نقدی' : 'افزایش کیف پول'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">{note.reason || '-'}</td>
                      <td className="px-4 py-3.5 text-[11px] text-slate-400">
                        {formatJalali(note.created_at, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar
                currentPage={creditNotesData?.current_page ?? creditPage}
                lastPage={creditNotesData?.last_page ?? 1}
                total={creditNotesData?.total}
                onPageChange={setCreditPage}
              />
            </div>
          )}
        </Card>
      )}

      {/* Create Invoice Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title={fa.billing.createInvoice}
        description="افزودن ردیف‌های کالا یا خدمات، محاسبه خودکار مالیات بر ارزش افزوده و صدور آنی رسید"
        maxWidth="xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              انتخاب مشتری
            </label>
            <Select
              value={selectedContactId}
              onChange={(e) => setSelectedContactId(e.target.value)}
              aria-label="انتخاب مشتری"
            >
              {contactsData?.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} — موجودی کیف پول: {formatToman(c.credit_balance)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                اقلام و خدمات فاکتور:
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={handleAddItemRow}
              >
                افزودن ردیف
              </Button>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-[#141517]/70"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    ردیف {toPersianDigits(idx + 1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItemRow(idx)}
                    aria-label="حذف ردیف"
                    className="rounded-full p-1.5 text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start">
                  <div className="sm:col-span-6">
                    <Input
                      label="شرح خدمت / کالا"
                      value={item.name}
                      onChange={(e) => {
                        const next = [...items]
                        next[idx].name = e.target.value
                        setItems(next)
                      }}
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="تعداد"
                      type="number"
                      dir="ltr"
                      value={String(item.quantity)}
                      onChange={(e) => {
                        const next = [...items]
                        next[idx].quantity = parseFloat(e.target.value) || 1
                        setItems(next)
                      }}
                      required
                    />
                  </div>
                  <div className="min-w-0 sm:col-span-4">
                    <TomanAmountInput
                      label="مبلغ واحد (تومان)"
                      value={item.unit_price}
                      onChange={(val) => {
                        const next = [...items]
                        next[idx].unit_price = val
                        setItems(next)
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Input
            label="توضیحات فاکتور (اختیاری)"
            value={invoiceNotes}
            onChange={(e) => setInvoiceNotes(e.target.value)}
          />

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={createInvoiceMutation.isPending}>
              صدور فاکتور و نمایش چاپگر رسید
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={!!paymentInvoice}
        onClose={() => setPaymentInvoice(null)}
        title={`${fa.billing.recordPayment} — فاکتور ${paymentInvoice?.invoice_number || ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            paymentMutation.mutate()
          }}
          className="space-y-4"
        >
          <TomanAmountInput
            label="مبلغ دریافتی (تومان)"
            value={payAmount}
            onChange={(val) => setPayAmount(String(val))}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              روش دریافت وجه
            </label>
            <Select
              value={payMethod}
              onChange={(e: any) => setPayMethod(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="card">{fa.billing.paymentMethodCard}</option>
              <option value="cash">{fa.billing.paymentMethodCash}</option>
              <option value="credit">{fa.billing.paymentMethodCredit}</option>
              <option value="gateway">{fa.billing.paymentMethodGateway}</option>
              <option value="cheque">{fa.billing.paymentMethodCheque}</option>
            </Select>
          </div>

          {payMethod === 'cheque' && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="شماره صیادی چک"
                dir="ltr"
                value={chequeNumber}
                onChange={(e) => setChequeNumber(e.target.value)}
                required
              />
              <Input
                label="نام بانک"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPaymentInvoice(null)}
            >
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={paymentMutation.isPending}>
              ثبت نهایی پرداخت
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Credit Note / Refund Modal */}
      <Modal
        isOpen={!!refundInvoice}
        onClose={() => setRefundInvoice(null)}
        title={`اعتبارنامه / بازپرداخت — فاکتور ${refundInvoice?.invoice_number || ''}`}
        description="بازپرداخت از محل مبلغ پرداخت‌شده فاکتور انجام می‌شود و سند حسابداری آن خودکار ثبت می‌گردد."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            refundMutation.mutate()
          }}
          className="space-y-4"
        >
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 p-3 text-xs text-slate-600 dark:text-slate-300">
            مبلغ پرداخت‌شده قابل بازپرداخت:{' '}
            <span className="font-bold text-emerald-600">
              {formatToman(refundInvoice?.paid_amount || 0)}
            </span>
          </div>

          <TomanAmountInput
            label="مبلغ اعتبارنامه / بازپرداخت (تومان)"
            value={refundAmount}
            onChange={(val) => setRefundAmount(String(val))}
          />

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              روش بازپرداخت
            </label>
            <Select
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value as 'wallet' | 'cash')}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="wallet">افزایش اعتبار کیف پول مشتری</option>
              <option value="cash">بازپرداخت نقدی</option>
            </Select>
          </div>

          <Input
            label="دلیل (اختیاری)"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="مثلاً رضایت مشتری یا لغو بخشی از خدمات"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRefundInvoice(null)}
            >
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={refundMutation.isPending}>
              صدور اعتبارنامه و ثبت سند
            </Button>
          </div>
        </form>
      </Modal>

      {/* Customer Wallet Top-up Modal */}
      <Modal
        isOpen={walletOpen}
        onClose={() => setWalletOpen(false)}
        title={fa.billing.topupWallet}
        description="افزایش موجودی کیف پول مشتری جهت کسر خودکار در فاکتورها"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            topupMutation.mutate()
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              انتخاب مشتری
            </label>
            <Select
              value={walletContactId}
              onChange={(e) => setWalletContactId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {contactsData?.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} (موجودی فعلی: {formatToman(c.credit_balance)})
                </option>
              ))}
            </Select>
          </div>

          <TomanAmountInput
            label="مبلغ افزایش اعتبار (تومان)"
            value={walletAmount}
            onChange={(val) => setWalletAmount(String(val))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setWalletOpen(false)}
            >
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={topupMutation.isPending}>
              شارژ کیف پول
            </Button>
          </div>
        </form>
      </Modal>

      {/* dqnamo Receipt Printer Component */}
      <InvoiceReceiptPrinter
        invoiceId={receiptInvoiceId}
        isOpen={!!receiptInvoiceId}
        onClose={() => setReceiptInvoiceId(null)}
      />

      <InvoicePdfPreviewModal
        invoiceId={pdfPreviewInvoiceId}
        isOpen={!!pdfPreviewInvoiceId}
        onClose={() => setPdfPreviewInvoiceId(null)}
      />
    </div>
  )
}
