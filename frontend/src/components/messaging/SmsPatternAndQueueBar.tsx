import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import { ClockIcon, SparklesIcon, WalletIcon, XCircleIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { notify } from '../../lib/notify'
import { formatToman } from '../../lib/currency'
import { toPersianDigits } from '../../lib/numerals'

export const SmsPatternAndQueueBar: React.FC = () => {
  const queryClient = useQueryClient()
  const [phone, setPhone] = useState('')
  const [patternCode, setPatternCode] = useState('verify-appointment')
  const [param1, setParam1] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')

  const { data: balance } = useQuery<{
    provider: string
    sender_number: string
    balance_rial: number
    remaining_sms_estimate: number
  }>({
    queryKey: ['sms-v4-balance'],
    queryFn: async () => {
      const res = await apiClient.get('/messages/balance')
      return res.data
    },
  })

  const { data: scheduled } = useQuery<{
    data: Array<{ id: number; to_address: string; subject?: string; scheduled_at?: string; status: string }>
  }>({
    queryKey: ['sms-v4-scheduled'],
    queryFn: async () => {
      const res = await apiClient.get('/messages/scheduled')
      return res.data
    },
  })

  const sendPatternMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/messages/send-pattern', {
        to_address: phone,
        pattern_code: patternCode,
        params: param1 ? { token: param1 } : {},
        scheduled_at: scheduledAt || null,
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['sms-v4-scheduled'] })
      setPhone('')
      setParam1('')
      notify.success(res.message || 'پیامک پترنی ارسال شد')
    },
    onError: () => notify.error('خطا در ارسال پیامک پترنی'),
  })

  const cancelMutation = useMutation({
    mutationFn: async (id: number) => apiClient.post(`/messages/scheduled/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sms-v4-scheduled'] })
      notify.success('پیامک زمان‌بندی‌شده لغو شد')
    },
  })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" dir="rtl">
      {/* Live SMS Balance + Fast Service Pattern Sender */}
      <Card className="lg:col-span-7 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-black text-slate-900 dark:text-white">
              ارسال پیامک خدماتی پترنی (عبور از بلک‌لیست)
            </span>
          </div>
          {balance && (
            <Chip size="sm" variant="soft" color="success">
              <WalletIcon className="h-3.5 w-3.5 ml-1 inline" />
              اعتبار {balance.provider}: {formatToman(balance.balance_rial)} (~{toPersianDigits(balance.remaining_sms_estimate)} پیامک)
            </Chip>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            dir="ltr"
            placeholder="0912..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
          />
          <input
            dir="ltr"
            placeholder="کد پترن (Pattern ID)"
            value={patternCode}
            onChange={(e) => setPatternCode(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono"
          />
          <input
            placeholder="پارامتر اول (مثلاً نام/کد)"
            value={param1}
            onChange={(e) => setParam1(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <Button
            size="sm"
            variant="primary"
            isDisabled={!phone.trim() || !patternCode.trim() || sendPatternMutation.isPending}
            onPress={() => sendPatternMutation.mutate()}
          >
            ارسال پترنی
          </Button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <ClockIcon className="h-3.5 w-3.5" />
          <span>زمان‌بندی ارسال در آینده (اختیاری):</span>
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-[11px]"
          />
        </div>
      </Card>

      {/* Scheduled SMS Queue */}
      <Card className="lg:col-span-5 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
            <ClockIcon className="h-4 w-4 text-amber-500" />
            صف پیامک‌های زمان‌بندی‌شده
          </span>
          <Chip size="sm" variant="soft" color="warning">
            {toPersianDigits((scheduled?.data ?? []).length)} در صف
          </Chip>
        </div>

        <div className="space-y-1.5 max-h-28 overflow-y-auto">
          {(scheduled?.data ?? []).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 text-[11px]"
            >
              <div className="min-w-0">
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200" dir="ltr">
                  {item.to_address}
                </span>
                <span className="text-slate-400 mr-2 truncate">{item.subject}</span>
              </div>
              <button
                type="button"
                onClick={() => cancelMutation.mutate(item.id)}
                className="text-rose-500 hover:text-rose-700 cursor-pointer flex items-center gap-0.5 font-bold"
              >
                <XCircleIcon className="h-4 w-4" />
                لغو
              </button>
            </div>
          ))}
          {(scheduled?.data ?? []).length === 0 && (
            <div className="text-[11px] text-slate-400 text-center py-3">
              پیامک زمان‌بندی‌شده‌ای در صف نیست.
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
