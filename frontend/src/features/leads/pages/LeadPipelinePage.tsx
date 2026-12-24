import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Funnel,
  Plus,
  UserCheck,
  MessageSquare,
  Trash2,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Badge } from '../../../components/ui/Badge'
import { Modal } from '../../../components/ui/Modal'
import { EmptyState } from '../../../components/ui/EmptyState'
import { formatToman } from '../../../lib/currency'
import { formatJalali } from '../../../lib/jalali'
import { toPersianDigits } from '../../../lib/numerals'
import { fa } from '../../../i18n/fa'
import { Select } from '../../../components/ui/Select'

interface LeadStage {
  id: number
  name: string
  slug: string
  color: string
  sort_order: number
  is_won: boolean
  is_lost: boolean
  leads_count: number
  leads_value: number
  leads?: Lead[]
}

interface Lead {
  id: number
  title: string
  contact_name: string | null
  phone: string | null
  email: string | null
  source: string
  stage_id: number
  status: 'open' | 'won' | 'lost'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  value_amount: string | number
  next_follow_up_at: string | null
  last_activity_at: string | null
  notes: string | null
  converted_contact_id: number | null
  stage?: LeadStage
  assigned_user?: { id: number; name: string } | null
  activities?: LeadActivity[]
}

interface LeadActivity {
  id: number
  type: string
  title: string | null
  description: string | null
  created_at: string
  user?: { id: number; name: string } | null
}

interface PipelineResponse {
  stages: LeadStage[]
  stats: {
    total: number
    open: number
    won: number
    lost: number
    conversion_rate: number
    open_value: number
    won_value: number
  }
}

const PRIORITY_MAP: Record<
  Lead['priority'],
  { label: string; variant: 'danger' | 'warning' | 'primary' | 'neutral' }
> = {
  urgent: { label: 'فوری', variant: 'danger' },
  high: { label: 'بالا', variant: 'warning' },
  medium: { label: 'متوسط', variant: 'primary' },
  low: { label: 'عادی', variant: 'neutral' },
}

const SOURCE_LABELS: Record<string, string> = {
  call: 'تماس تلفنی',
  website: 'وب‌سایت',
  instagram: 'اینستاگرام',
  referral: 'معرفی',
  ivr: 'منشی هوشمند',
  manual: 'ثبت دستی',
  campaign: 'کمپین',
  other: 'سایر',
}

const ACTIVITY_LABELS: Record<string, string> = {
  note: 'یادداشت',
  call: 'تماس',
  sms: 'پیامک',
  meeting: 'جلسه',
  task: 'وظیفه',
  stage_change: 'تغییر مرحله',
  conversion: 'تبدیل به مشتری',
  system: 'سیستمی',
}

export const LeadPipelinePage: React.FC = () => {
  const queryClient = useQueryClient()
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban')
  const [search, setSearch] = useState('')
  const [mineOnly, setMineOnly] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [detailLeadId, setDetailLeadId] = useState<number | null>(null)

  const [form, setForm] = useState({
    title: '',
    contact_name: '',
    phone: '',
    email: '',
    source: 'manual',
    value_amount: '',
    priority: 'medium' as Lead['priority'],
    next_follow_up_at: '',
    notes: '',
  })

  const [activityForm, setActivityForm] = useState({
    type: 'note',
    title: '',
    description: '',
    next_follow_up_at: '',
  })

  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (mineOnly) params.set('mine', '1')

  const { data: pipeline, isLoading } = useQuery<PipelineResponse>({
    queryKey: ['leads-pipeline', search, mineOnly],
    queryFn: async () => {
      const res = await apiClient.get(`/leads/pipeline${params.toString() ? `?${params.toString()}` : ''}`)
      return res.data
    },
  })

  const { data: detailLead, isLoading: detailLoading } = useQuery<Lead>({
    queryKey: ['lead-detail', detailLeadId],
    queryFn: async () => {
      const res = await apiClient.get(`/leads/${detailLeadId}`)
      return res.data.data
    },
    enabled: !!detailLeadId,
  })

  const refreshLeads = () => {
    queryClient.invalidateQueries({ queryKey: ['leads-pipeline'] })
    queryClient.invalidateQueries({ queryKey: ['lead-detail'] })
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/leads', {
        title: form.title,
        contact_name: form.contact_name || null,
        phone: form.phone || null,
        email: form.email || null,
        source: form.source,
        value_amount: parseFloat(form.value_amount) || 0,
        priority: form.priority,
        next_follow_up_at: form.next_follow_up_at || null,
        notes: form.notes || null,
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshLeads()
      setCreateOpen(false)
      setForm({
        title: '',
        contact_name: '',
        phone: '',
        email: '',
        source: 'manual',
        value_amount: '',
        priority: 'medium',
        next_follow_up_at: '',
        notes: '',
      })
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || fa.common.error)
    },
  })

  const moveStageMutation = useMutation({
    mutationFn: async ({ leadId, stageId }: { leadId: number; stageId: number }) => {
      const res = await apiClient.post(`/leads/${leadId}/stage`, { stage_id: stageId })
      return res.data
    },
    onSuccess: (res) => {
      refreshLeads()
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || fa.common.error)
    },
  })

  const activityMutation = useMutation({
    mutationFn: async () => {
      if (!detailLeadId) return
      const res = await apiClient.post(`/leads/${detailLeadId}/activities`, {
        type: activityForm.type,
        title: activityForm.title || null,
        description: activityForm.description || null,
        next_follow_up_at: activityForm.next_follow_up_at || null,
      })
      return res.data
    },
    onSuccess: (res) => {
      refreshLeads()
      setActivityForm({ type: 'note', title: '', description: '', next_follow_up_at: '' })
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.errors?.description?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const convertMutation = useMutation({
    mutationFn: async (leadId: number) => {
      const res = await apiClient.post(`/leads/${leadId}/convert`)
      return res.data
    },
    onSuccess: (res) => {
      refreshLeads()
      setErrorMsg(null)
      setFeedback(res.message)
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.errors?.phone?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (leadId: number) => {
      const res = await apiClient.delete(`/leads/${leadId}`)
      return res.data
    },
    onSuccess: (res) => {
      refreshLeads()
      setDetailLeadId(null)
      setErrorMsg(null)
      setFeedback(res.message)
    },
  })

  const stages = pipeline?.stages || []
  const stats = pipeline?.stats
  const allLeads = stages.flatMap((stage) => stage.leads || [])

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Funnel className="h-6 w-6 text-blue-600" />
            قیف فروش و سرنخ‌ها
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            پیگیری سرنخ‌ها از تماس اولیه تا تبدیل به مشتری و ثبت فعالیت‌ها
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={mineOnly ? 'primary' : 'outline'}
            onClick={() => setMineOnly((value) => !value)}
          >
            فقط سرنخ‌های من
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            ثبت سرنخ جدید
          </Button>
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

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <Card className="p-4">
          <div className="text-[11px] font-bold text-slate-400">کل سرنخ‌ها</div>
          <div className="mt-1 text-lg font-black text-slate-900 dark:text-slate-100">
            {toPersianDigits(stats?.total ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-bold text-slate-400">در حال پیگیری</div>
          <div className="mt-1 text-lg font-black text-blue-600">
            {toPersianDigits(stats?.open ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-bold text-slate-400">تبدیل‌شده</div>
          <div className="mt-1 text-lg font-black text-emerald-600">
            {toPersianDigits(stats?.won ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-bold text-slate-400">ناموفق</div>
          <div className="mt-1 text-lg font-black text-rose-600">
            {toPersianDigits(stats?.lost ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-bold text-slate-400">نرخ تبدیل</div>
          <div className="mt-1 text-lg font-black text-amber-600">
            {toPersianDigits(stats?.conversion_rate ?? 0)}٪
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-bold text-slate-400">ارزش قیف باز</div>
          <div className="mt-1 text-sm font-black text-slate-900 dark:text-slate-100">
            {formatToman(stats?.open_value ?? 0)}
          </div>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`pb-2.5 px-4 text-xs font-bold border-b-2 cursor-pointer ${
              viewMode === 'kanban'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            بورد کانبان
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`pb-2.5 px-4 text-xs font-bold border-b-2 cursor-pointer ${
              viewMode === 'list'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            نمای جدولی
          </button>
        </div>

        <div className="w-full sm:w-72">
          <Input
            placeholder="جستجو در عنوان، نام، شماره یا ایمیل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <Card className="p-12 text-center text-xs text-slate-400">{fa.common.loading}</Card>
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {stages.map((stage) => {
            const stageLeads = stage.leads || []
            return (
              <div
                key={stage.id}
                className="min-w-[270px] w-[270px] shrink-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 space-y-3"
              >
                <div
                  className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-800"
                  style={{ borderTopColor: stage.color }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: stage.color }}
                    />
                    <span className="text-xs font-black text-slate-800 dark:text-white">
                      {stage.name}
                    </span>
                  </div>
                  <Badge variant="neutral">{toPersianDigits(stageLeads.length)}</Badge>
                </div>

                <div className="text-[10px] text-slate-400 font-bold">
                  ارزش مرحله: {formatToman(stage.leads_value)}
                </div>

                {stageLeads.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-slate-400">سرنخی در این مرحله نیست</p>
                ) : (
                  <div className="space-y-2.5">
                    {stageLeads.map((lead) => (
                      <Card
                        key={lead.id}
                        className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl"
                      >
                        <div className="p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailLeadId(lead.id)}
                              className="text-right text-xs font-extrabold text-slate-900 dark:text-white leading-5 hover:text-blue-600 cursor-pointer"
                            >
                              {lead.title}
                            </button>
                            <Badge variant={PRIORITY_MAP[lead.priority]?.variant || 'neutral'}>
                              {PRIORITY_MAP[lead.priority]?.label || lead.priority}
                            </Badge>
                          </div>

                          <div className="space-y-1 text-[11px] text-slate-500">
                            {lead.contact_name && <div>{lead.contact_name}</div>}
                            {lead.phone && (
                              <div className="font-mono text-slate-600 dark:text-slate-400">
                                {toPersianDigits(lead.phone)}
                              </div>
                            )}
                            <div className="font-bold text-emerald-600">
                              {formatToman(lead.value_amount)}
                            </div>
                          </div>

                          {lead.next_follow_up_at && (
                            <div className="text-[10px] font-bold text-amber-600">
                              پیگیری بعدی: {formatJalali(lead.next_follow_up_at, true)}
                            </div>
                          )}

                          {lead.converted_contact_id ? (
                            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              تبدیل‌شده به مشتری
                            </div>
                          ) : (
                            <Select
                              value={lead.stage_id}
                              onChange={(e) =>
                                moveStageMutation.mutate({
                                  leadId: lead.id,
                                  stageId: parseInt(e.target.value),
                                })
                              }
                              className="w-full min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-[11px] font-bold"
                            >
                              {stages.map((option) => (
                                <option key={option.id} value={option.id}>
                                  انتقال به: {option.name}
                                </option>
                              ))}
                            </Select>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          {allLeads.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="هنوز سرنخی ثبت نشده است"
                actionLabel="ثبت سرنخ جدید"
                onAction={() => setCreateOpen(true)}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3.5">عنوان</th>
                    <th className="px-4 py-3.5">مخاطب</th>
                    <th className="px-4 py-3.5">منبع</th>
                    <th className="px-4 py-3.5">مرحله</th>
                    <th className="px-4 py-3.5">ارزش</th>
                    <th className="px-4 py-3.5">اولویت</th>
                    <th className="px-4 py-3.5">پیگیری بعدی</th>
                    <th className="px-4 py-3.5">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                        {lead.title}
                      </td>
                      <td className="px-4 py-3.5">
                        <div>{lead.contact_name || '-'}</div>
                        {lead.phone && (
                          <div className="font-mono text-[11px] text-slate-400">
                            {toPersianDigits(lead.phone)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {SOURCE_LABELS[lead.source] || lead.source}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={lead.status === 'won' ? 'success' : lead.status === 'lost' ? 'danger' : 'primary'}>
                          {lead.stage?.name || '-'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-emerald-600">
                        {formatToman(lead.value_amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={PRIORITY_MAP[lead.priority]?.variant || 'neutral'}>
                          {PRIORITY_MAP[lead.priority]?.label || lead.priority}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-slate-400">
                        {lead.next_follow_up_at ? formatJalali(lead.next_follow_up_at, true) : '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <Button size="sm" variant="outline" onClick={() => setDetailLeadId(lead.id)}>
                          جزئیات
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Create Lead Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="ثبت سرنخ جدید"
        description="اطلاعات تماس و ارزش تخمینی سرنخ را وارد کنید."
        maxWidth="xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setErrorMsg(null)
            createMutation.mutate()
          }}
          className="space-y-4"
        >
          <Input
            label="عنوان سرنخ"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="مثلاً درخواست مشاوره ایمپلنت"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="نام مخاطب"
              value={form.contact_name}
              onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
              placeholder="علی رضایی"
            />
            <Input
              label="شماره تماس"
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="09121234567"
            />
            <Input
              label="ایمیل"
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                منبع
              </label>
              <Select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              label="ارزش تخمینی (تومان)"
              type="number"
              dir="ltr"
              min="0"
              value={form.value_amount}
              onChange={(e) => setForm({ ...form, value_amount: e.target.value })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                اولویت
              </label>
              <Select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Lead['priority'] })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="low">عادی</option>
                <option value="medium">متوسط</option>
                <option value="high">بالا</option>
                <option value="urgent">فوری</option>
              </Select>
            </div>
            <Input
              label="تاریخ پیگیری بعدی (اختیاری)"
              type="date"
              dir="ltr"
              value={form.next_follow_up_at}
              onChange={(e) => setForm({ ...form, next_follow_up_at: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              توضیحات
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              ثبت سرنخ
            </Button>
          </div>
        </form>
      </Modal>

      {/* Lead Detail Modal */}
      <Modal
        isOpen={!!detailLeadId}
        onClose={() => setDetailLeadId(null)}
        title={detailLead ? `جزئیات سرنخ: ${detailLead.title}` : 'جزئیات سرنخ'}
        maxWidth="xl"
      >
        {detailLoading || !detailLead ? (
          <div className="p-10 text-center text-xs text-slate-400">{fa.common.loading}</div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 p-4 text-xs">
              <div>
                <span className="text-slate-400">مخاطب: </span>
                <span className="font-bold">{detailLead.contact_name || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400">شماره تماس: </span>
                <span className="font-mono font-bold">
                  {detailLead.phone ? toPersianDigits(detailLead.phone) : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400">مرحله: </span>
                <span className="font-bold">{detailLead.stage?.name || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400">وضعیت: </span>
                <span className="font-bold">
                  {detailLead.status === 'won'
                    ? 'تبدیل‌شده'
                    : detailLead.status === 'lost'
                      ? 'ناموفق'
                      : 'در حال پیگیری'}
                </span>
              </div>
              <div>
                <span className="text-slate-400">ارزش: </span>
                <span className="font-bold text-emerald-600">
                  {formatToman(detailLead.value_amount)}
                </span>
              </div>
              <div>
                <span className="text-slate-400">پیگیری بعدی: </span>
                <span className="font-bold">
                  {detailLead.next_follow_up_at
                    ? formatJalali(detailLead.next_follow_up_at, true)
                    : '-'}
                </span>
              </div>
              {detailLead.notes && (
                <div className="sm:col-span-2">
                  <span className="text-slate-400">توضیحات: </span>
                  <span>{detailLead.notes}</span>
                </div>
              )}
            </div>

            {!detailLead.converted_contact_id ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  icon={<UserCheck className="h-4 w-4" />}
                  isLoading={convertMutation.isPending}
                  onClick={() => convertMutation.mutate(detailLead.id)}
                >
                  تبدیل به مشتری
                </Button>
                <Button
                  variant="outline"
                  icon={<Trash2 className="h-4 w-4 text-rose-500" />}
                  isLoading={deleteMutation.isPending}
                  onClick={() => {
                    if (window.confirm('این سرنخ حذف شود؟')) {
                      deleteMutation.mutate(detailLead.id)
                    }
                  }}
                >
                  حذف سرنخ
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                این سرنخ به مشتری تبدیل شده است.
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100">
                <RefreshCw className="h-4 w-4 text-blue-600" />
                ثبت فعالیت و پیگیری
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setErrorMsg(null)
                  activityMutation.mutate()
                }}
                className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      نوع فعالیت
                    </label>
                    <Select
                      value={activityForm.type}
                      onChange={(e) => setActivityForm({ ...activityForm, type: e.target.value })}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="note">یادداشت</option>
                      <option value="call">تماس</option>
                      <option value="sms">پیامک</option>
                      <option value="meeting">جلسه</option>
                      <option value="task">وظیفه</option>
                    </Select>
                  </div>
                  <Input
                    label="عنوان"
                    value={activityForm.title}
                    onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                  />
                  <Input
                    label="پیگیری بعدی"
                    type="date"
                    dir="ltr"
                    value={activityForm.next_follow_up_at}
                    onChange={(e) =>
                      setActivityForm({ ...activityForm, next_follow_up_at: e.target.value })
                    }
                  />
                  <div className="flex items-end">
                    <Button
                      type="submit"
                      className="w-full"
                      icon={<MessageSquare className="h-4 w-4" />}
                      isLoading={activityMutation.isPending}
                      disabled={!activityForm.title.trim() && !activityForm.description.trim()}
                    >
                      ثبت فعالیت
                    </Button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={activityForm.description}
                  onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                  placeholder="شرح پیگیری یا نتیجه تماس..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </form>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                تاریخچه فعالیت‌ها
              </div>
              {(detailLead.activities || []).length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  هنوز فعالیتی ثبت نشده است.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {(detailLead.activities || []).map((activity) => (
                    <div
                      key={activity.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="primary">
                            {ACTIVITY_LABELS[activity.type] || activity.type}
                          </Badge>
                          {activity.title && (
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {activity.title}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {formatJalali(activity.created_at, true)}
                          {activity.user?.name ? ` — ${activity.user.name}` : ''}
                        </span>
                      </div>
                      {activity.description && (
                        <p className="mt-1.5 text-slate-500 leading-5">{activity.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
