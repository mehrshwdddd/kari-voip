import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import { BanknotesIcon, CreditCardIcon, PlusIcon, HashtagIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { DeleteButton } from '../devigner/DeleteButton'
import { notify } from '../../lib/notify'

interface BankAccount {
  id: number
  bank_name: string
  owner_name: string
  account_number?: string
  card_number?: string
  sheba_number?: string
}

interface PosTerminal {
  id: number
  title: string
  bank_name?: string
  terminal_id: string
  merchant_id?: string
}

export const TreasuryAndCommercialStudio: React.FC = () => {
  const queryClient = useQueryClient()
  const [bankName, setBankName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [shebaNumber, setShebaNumber] = useState('')

  const [posTitle, setPosTitle] = useState('')
  const [posBank, setPosBank] = useState('')
  const [terminalId, setTerminalId] = useState('')

  const [invPrefix, setInvPrefix] = useState('INV-')
  const [invMiddle, setInvMiddle] = useState('1405')
  const [invPadding, setInvPadding] = useState('4')
  const [invSuffix, setInvSuffix] = useState('')
  const [previewNumber, setPreviewNumber] = useState('INV-1405-0001')

  const { data } = useQuery<{ bank_accounts: BankAccount[]; pos_terminals: PosTerminal[] }>({
    queryKey: ['treasury-settings'],
    queryFn: async () => {
      const res = await apiClient.get('/treasury')
      return res.data
    },
  })

  const addBankMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/treasury/bank-accounts', {
        bank_name: bankName,
        owner_name: ownerName,
        card_number: cardNumber || null,
        sheba_number: shebaNumber || null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treasury-settings'] })
      setBankName('')
      setOwnerName('')
      setCardNumber('')
      setShebaNumber('')
      notify.success('حساب بانکی با موفقیت ثبت شد')
    },
  })

  const deleteBankMutation = useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/treasury/bank-accounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treasury-settings'] })
      notify.success('حساب بانکی حذف شد')
    },
  })

  const addPosMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/treasury/pos-terminals', {
        title: posTitle,
        bank_name: posBank || null,
        terminal_id: terminalId,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treasury-settings'] })
      setPosTitle('')
      setPosBank('')
      setTerminalId('')
      notify.success('دستگاه کارتخوان ثبت شد')
    },
  })

  const deletePosMutation = useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/treasury/pos-terminals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['treasury-settings'] })
      notify.success('کارتخوان حذف شد')
    },
  })

  const handlePreviewNumber = async () => {
    try {
      const res = await apiClient.post('/treasury/preview-invoice-number', {
        prefix: invPrefix,
        middle: invMiddle,
        padding: Number(invPadding || 4),
        suffix: invSuffix,
      })
      setPreviewNumber(res.data.preview)
    } catch {
      notify.error('خطا در محاسبه پیش‌نمایش شماره')
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* 1. Dynamic Invoice Numbering Formula */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <HashtagIcon className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                فرمول شماره‌گذاری خودکار فاکتور و پیش‌فاکتور
              </h3>
              <p className="text-xs text-slate-500">
                الگوی پیشوند، سال شمسی و تعداد ارقام شمارنده را تنظیم کنید.
              </p>
            </div>
          </div>
          <Chip size="md" variant="soft" color="accent" className="font-mono font-black" dir="ltr">
            {previewNumber}
          </Chip>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500">پیشوند</label>
            <input
              dir="ltr"
              value={invPrefix}
              onChange={(e) => setInvPrefix(e.target.value)}
              className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500">میانی (سال/شعبه)</label>
            <input
              dir="ltr"
              value={invMiddle}
              onChange={(e) => setInvMiddle(e.target.value)}
              className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500">تعداد ارقام</label>
            <input
              type="number"
              min={2}
              max={8}
              dir="ltr"
              value={invPadding}
              onChange={(e) => setInvPadding(e.target.value)}
              className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500">پسوند</label>
            <input
              dir="ltr"
              value={invSuffix}
              onChange={(e) => setInvSuffix(e.target.value)}
              className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
            />
          </div>
          <Button variant="primary" size="sm" onPress={handlePreviewNumber}>
            پیش‌نمایش زنده
          </Button>
        </div>
      </Card>

      {/* 2. Bank Accounts */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BanknotesIcon className="h-5 w-5 text-emerald-600" />
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            حساب‌های بانکی و شماره شبا (جهت ثبت واریزی و چاپ فاکتور)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input
            placeholder="نام بانک (مثلاً ملت)"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            placeholder="نام صاحب حساب"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            dir="ltr"
            placeholder="شماره کارت ۱۶ رقمی"
            value={cardNumber}
            onChange={(e) => setCardNumber(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
          />
          <input
            dir="ltr"
            placeholder="IR..."
            value={shebaNumber}
            onChange={(e) => setShebaNumber(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
          />
          <Button
            variant="primary"
            size="sm"
            isDisabled={!bankName.trim() || !ownerName.trim() || addBankMutation.isPending}
            onPress={() => addBankMutation.mutate()}
          >
            <PlusIcon className="h-4 w-4" />
            ثبت حساب
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(data?.bank_accounts ?? []).map((acc) => (
            <div
              key={acc.id}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3"
            >
              <div>
                <div className="text-xs font-black text-slate-900 dark:text-white">
                  بانک {acc.bank_name} — {acc.owner_name}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5" dir="ltr">
                  {acc.card_number || acc.sheba_number || 'ثبت شده'}
                </div>
              </div>
              <DeleteButton label="" confirmLabel="حذف؟" onConfirm={() => deleteBankMutation.mutate(acc.id)} />
            </div>
          ))}
        </div>
      </Card>

      {/* 3. POS Terminals */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CreditCardIcon className="h-5 w-5 text-indigo-600" />
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            دستگاه‌های کارتخوان (POS)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            placeholder="عنوان دستگاه (مثلاً پوز پذیرش ۱)"
            value={posTitle}
            onChange={(e) => setPosTitle(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            placeholder="بانک پذیرنده"
            value={posBank}
            onChange={(e) => setPosBank(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            dir="ltr"
            placeholder="شماره ترمینال (Terminal ID)"
            value={terminalId}
            onChange={(e) => setTerminalId(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
          />
          <Button
            variant="primary"
            size="sm"
            isDisabled={!posTitle.trim() || !terminalId.trim() || addPosMutation.isPending}
            onPress={() => addPosMutation.mutate()}
          >
            <PlusIcon className="h-4 w-4" />
            ثبت پوز
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(data?.pos_terminals ?? []).map((pos) => (
            <div
              key={pos.id}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3"
            >
              <div>
                <div className="text-xs font-black text-slate-900 dark:text-white">
                  {pos.title} {pos.bank_name ? `(${pos.bank_name})` : ''}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5" dir="ltr">
                  Terminal: {pos.terminal_id}
                </div>
              </div>
              <DeleteButton label="" confirmLabel="حذف؟" onConfirm={() => deletePosMutation.mutate(pos.id)} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
