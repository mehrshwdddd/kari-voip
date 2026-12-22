import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ClipboardDocumentListIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Badge } from '../ui/Badge'
import { formatToman } from '../../lib/currency'
import { formatJalali } from '../../lib/jalali'

interface TreatmentPlanItem {
  id: number
  procedure_name: string
  tooth_number?: string | null
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled'
  price: number | string
}

interface TreatmentPlan {
  id: number
  title: string
  status: string
  total_amount: number | string
  notes?: string | null
  created_at: string
  items: TreatmentPlanItem[]
}

interface ApiError {
  response?: {
    status?: number
    data?: { message?: string }
  }
}

const STATUS_LABELS: Record<string, string> = {
  planned: 'برنامه‌ریزی‌شده',
  in_progress: 'در حال انجام',
  completed: 'انجام‌شده',
  cancelled: 'لغوشده',
}

const statusVariant = (status: string): 'success' | 'warning' | 'danger' | 'neutral' => {
  if (status === 'completed' || status === 'active') return 'success'
  if (status === 'in_progress') return 'warning'
  if (status === 'cancelled') return 'danger'
  return 'neutral'
}

export const TreatmentPlansPanel: React.FC<{ contactId: number }> = ({ contactId }) => {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<Array<{ procedure_name: string; tooth_number: string; price: string }>>([
    { procedure_name: '', tooth_number: '', price: '' },
  ])
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data, isLoading, isError, error: queryError } = useQuery<{ data: TreatmentPlan[] }>({
    queryKey: ['contact-treatment-plans', contactId],
    queryFn: async () => {
      const res = await apiClient.get(`/contacts/${contactId}/treatment-plans`)
      return res.data
    },
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/contacts/${contactId}/treatment-plans`, {
        title,
        notes: notes || null,
        items: items
          .filter((item) => item.procedure_name.trim() !== '')
          .map((item) => ({
            procedure_name: item.procedure_name,
            tooth_number: item.tooth_number || null,
            price: Number(item.price || 0),
          })),
      })
      return res.data
    },
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['contact-treatment-plans', contactId] })
      setMessage(res.message || 'طرح درمان ثبت شد.')
      setError(null)
      setTitle('')
      setNotes('')
      setItems([{ procedure_name: '', tooth_number: '', price: '' }])
    },
    onError: (err: unknown) => {
      const apiError = err as ApiError
      setError(apiError.response?.data?.message || 'ثبت طرح درمان ناموفق بود.')
      setMessage(null)
    },
  })

  const itemMutation = useMutation({
    mutationFn: async ({ itemId, status }: { itemId: number; status: string }) => {
      const res = await apiClient.put(`/treatment-plan-items/${itemId}`, { status })
      return res.data
    },
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['contact-treatment-plans', contactId] })
      setMessage(res.message || 'وضعیت آیتم طرح درمان به‌روزرسانی شد.')
      setError(null)
    },
    onError: (err: unknown) => {
      const apiError = err as ApiError
      setError(apiError.response?.data?.message || 'به‌روزرسانی آیتم طرح درمان ناموفق بود.')
    },
  })

  if (isError && (queryError as ApiError)?.response?.status === 403) {
    return (
      <Card className="p-6 text-center text-xs text-slate-500 dark:text-slate-400" dir="rtl">
        دسترسی به طرح درمان صرفاً برای پزشکان و کادر درمان مجاز است.
      </Card>
    )
  }

  const plans = data?.data ?? []
  const hasValidItem = items.some((item) => item.procedure_name.trim() !== '')

  const updateItemRow = (index: number, field: 'procedure_name' | 'tooth_number' | 'price', value: string) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)))
  }

  return (
    <div className="space-y-4" dir="rtl">
      <Card className="p-5 space-y-4" data-testid="treatment-plan-form">
        <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-slate-100">
          <ClipboardDocumentListIcon className="h-4 w-4 text-blue-600" />
          <span>ثبت طرح درمان ساختارمند</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="عنوان طرح درمان"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً طرح درمان دندان ۱۶"
          />
          <Input
            label="توضیحات (اختیاری)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-500">آیتم‌های درمان</div>
          {items.map((item, index) => (
            <div key={index} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-5">
                <Input
                  label="نام اقدام"
                  value={item.procedure_name}
                  onChange={(e) => updateItemRow(index, 'procedure_name', e.target.value)}
                  placeholder="ترمیم کامپوزیت"
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="شماره دندان"
                  value={item.tooth_number}
                  onChange={(e) => updateItemRow(index, 'tooth_number', e.target.value)}
                  placeholder="16"
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  label="هزینه (تومان)"
                  type="number"
                  min={0}
                  dir="ltr"
                  value={item.price}
                  onChange={(e) => updateItemRow(index, 'price', e.target.value)}
                  placeholder="500000"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={items.length <= 1}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                  icon={<TrashIcon className="h-3.5 w-3.5" />}
                >
                  حذف
                </Button>
              </div>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setItems((prev) => [...prev, { procedure_name: '', tooth_number: '', price: '' }])}
            icon={<PlusIcon className="h-3.5 w-3.5" />}
          >
            افزودن آیتم
          </Button>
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

        <div className="flex justify-end">
          <Button
            size="sm"
            isLoading={createMutation.isPending}
            disabled={!title.trim() || !hasValidItem}
            onClick={() => createMutation.mutate()}
          >
            ثبت طرح درمان
          </Button>
        </div>
      </Card>

      <div className="space-y-3">
        {isLoading ? (
          <Card className="p-8 text-center text-xs text-slate-400">در حال بارگذاری طرح‌های درمان...</Card>
        ) : plans.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-400">هنوز طرح درمانی برای این بیمار ثبت نشده است.</Card>
        ) : (
          plans.map((plan) => (
            <Card key={plan.id} className="p-4 space-y-3" data-testid="treatment-plan-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-slate-900 dark:text-slate-100">{plan.title}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    ثبت‌شده در {formatJalali(plan.created_at)} · مبلغ کل: {formatToman(plan.total_amount)}
                  </div>
                </div>
                <Badge variant={statusVariant(plan.status)}>
                  {plan.status === 'active' ? 'فعال' : STATUS_LABELS[plan.status] || plan.status}
                </Badge>
              </div>

              {plan.notes && <div className="text-[11px] text-slate-500">{plan.notes}</div>}

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50/80 dark:bg-slate-800/40 text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2">اقدام</th>
                      <th className="px-3 py-2">دندان</th>
                      <th className="px-3 py-2">هزینه</th>
                      <th className="px-3 py-2">وضعیت</th>
                      <th className="px-3 py-2 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {plan.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100">{item.procedure_name}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-500">{item.tooth_number || '—'}</td>
                        <td className="px-3 py-2.5">{formatToman(item.price)}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant={statusVariant(item.status)}>{STATUS_LABELS[item.status] || item.status}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {item.status !== 'completed' && item.status !== 'cancelled' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              isLoading={itemMutation.isPending}
                              onClick={() => itemMutation.mutate({ itemId: item.id, status: 'completed' })}
                            >
                              تکمیل آیتم
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-400">نهایی</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
