import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, Minus, Plus } from 'lucide-react'
import { apiClient } from '../../lib/api/client'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Badge } from '../ui/Badge'
import { toPersianDigits } from '../../lib/numerals'
import { formatJalali } from '../../lib/jalali'

interface LoyaltyTransaction {
  id: number
  points: number
  type: 'earn' | 'redeem'
  reason?: string | null
  created_at: string
}

interface LoyaltyResponse {
  points_balance: number
  data: LoyaltyTransaction[]
}

interface ApiError {
  response?: {
    status?: number
    data?: { message?: string; errors?: Record<string, string[]> }
  }
}

export const ContactLoyaltyPanel: React.FC<{ contactId: number }> = ({ contactId }) => {
  const queryClient = useQueryClient()
  const [points, setPoints] = useState('')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data, isLoading, isError, error: queryError } = useQuery<LoyaltyResponse>({
    queryKey: ['contact-loyalty', contactId],
    queryFn: async () => {
      const res = await apiClient.get(`/contacts/${contactId}/loyalty`)
      return res.data
    },
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: async (action: 'earn' | 'redeem') => {
      const res = await apiClient.post(`/contacts/${contactId}/loyalty/${action}`, {
        points: Number(points),
        reason: reason || undefined,
      })
      return res.data
    },
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['contact-loyalty', contactId] })
      queryClient.invalidateQueries({ queryKey: ['contact', String(contactId)] })
      queryClient.invalidateQueries({ queryKey: ['contact', contactId] })
      setMessage(res.message || 'امتیاز باشگاه مشتریان به‌روزرسانی شد.')
      setError(null)
      setPoints('')
      setReason('')
    },
    onError: (err: unknown) => {
      const apiError = err as ApiError
      setError(
        apiError.response?.data?.errors?.points?.[0] ||
          apiError.response?.data?.message ||
          'عملیات امتیاز ناموفق بود.'
      )
      setMessage(null)
    },
  })

  if (isError && (queryError as ApiError)?.response?.status === 403) {
    return (
      <Card className="p-6 text-center text-xs text-slate-500 dark:text-slate-400" dir="rtl">
        شما مجوز مشاهده باشگاه مشتریان این مشتری را ندارید.
      </Card>
    )
  }

  const balance = data?.points_balance ?? 0
  const transactions = data?.data ?? []

  return (
    <div className="space-y-4" dir="rtl">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">موجودی امتیاز باشگاه مشتریان</div>
            <div className="text-xl font-black text-amber-600" data-testid="loyalty-balance">
              {toPersianDigits(balance)} امتیاز
            </div>
          </div>
        </div>
        <div className="text-[11px] text-slate-400 leading-5">
          هر پرداخت موفق به ازای هر ۱۰٬۰۰۰ واحد، ۱ امتیاز به مشتری می‌دهد.
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="text-xs font-black text-slate-900 dark:text-slate-100">ثبت امتیاز یا استفاده از امتیاز</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="تعداد امتیاز"
            type="number"
            min={1}
            dir="ltr"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder="مثلاً 100"
          />
          <div className="sm:col-span-2">
            <Input
              label="دلیل / توضیح"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="معرفی دوست، تخفیف نوبت و ..."
            />
          </div>
        </div>

        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            isLoading={mutation.isPending}
            disabled={!points || Number(points) <= 0}
            onClick={() => mutation.mutate('redeem')}
            icon={<Minus className="h-3.5 w-3.5" />}
          >
            استفاده از امتیاز
          </Button>
          <Button
            size="sm"
            isLoading={mutation.isPending}
            disabled={!points || Number(points) <= 0}
            onClick={() => mutation.mutate('earn')}
            icon={<Plus className="h-3.5 w-3.5" />}
          >
            افزودن امتیاز
          </Button>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-black text-slate-900 dark:text-slate-100">
          تاریخچه امتیازها
        </div>
        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400">در حال بارگذاری...</div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">هنوز تراکنش امتیازی ثبت نشده است.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/40 text-slate-500 font-bold">
                <tr>
                  <th className="px-4 py-3">نوع</th>
                  <th className="px-4 py-3">امتیاز</th>
                  <th className="px-4 py-3">دلیل</th>
                  <th className="px-4 py-3">تاریخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3">
                      <Badge variant={tx.type === 'earn' ? 'success' : 'warning'}>
                        {tx.type === 'earn' ? 'کسب امتیاز' : 'استفاده از امتیاز'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-bold">{toPersianDigits(tx.points)}</td>
                    <td className="px-4 py-3 text-slate-500">{tx.reason || '—'}</td>
                    <td className="px-4 py-3 text-slate-400">{formatJalali(tx.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
