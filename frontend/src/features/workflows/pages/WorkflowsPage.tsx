import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Switch } from '@heroui/react'
import {
  BoltIcon,
  PlusIcon,
  PlayIcon,
  SparklesIcon,
  ClockIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { ResponsiveOverlay } from '../../../design-system/ResponsiveOverlay'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'
import { DeleteButton } from '../../../components/devigner/DeleteButton'
import { notify } from '../../../lib/notify'
import { toPersianDigits } from '../../../lib/numerals'
import { formatJalali } from '../../../lib/jalali'
import { StatefulWorkflowStudio } from '../../../components/workflows/StatefulWorkflowStudio'
import { Select } from '../../../components/ui/Select'

interface WorkflowAction {
  type: 'create_invoice' | 'create_followup_appointment' | 'send_sms' | 'create_task' | 'send_notification'
  config: Record<string, any>
}

interface AutomationWorkflow {
  id: number
  name: string
  description?: string | null
  trigger_event: string
  conditions?: Array<{ field: string; operator: string; value: string }>
  actions: WorkflowAction[]
  is_active: boolean
  executions_count: number
  last_executed_at?: string | null
}

interface WorkflowLog {
  id: number
  workflow_id: number
  workflow?: { id: number; name: string }
  trigger_event: string
  status: string
  executed_actions?: Array<Record<string, any>>
  error_message?: string | null
  created_at: string
}

const TRIGGERS: Array<{ id: string; label: string }> = [
  { id: 'appointment.created', label: 'هنگام ثبت نوبت جدید' },
  { id: 'appointment.completed', label: 'هنگام تکمیل نوبت مشتری' },
  { id: 'appointment.no_show', label: 'هنگام عدم حضور مشتری در نوبت' },
  { id: 'invoice.created', label: 'هنگام صدور فاکتور جدید' },
  { id: 'invoice.paid', label: 'هنگام پرداخت کامل فاکتور' },
  { id: 'call.missed', label: 'هنگام تماس ورودی بی‌پاسخ' },
  { id: 'contact.created', label: 'هنگام ثبت مشتری جدید در CRM' },
]

const ACTION_TYPES: Array<{ id: WorkflowAction['type']; label: string }> = [
  { id: 'create_invoice', label: 'صدور خودکار فاکتور' },
  { id: 'create_followup_appointment', label: 'ثبت خودکار نوبت پیگیری' },
  { id: 'send_sms', label: 'ارسال پیامک هوشمند به مشتری' },
  { id: 'create_task', label: 'ساخت خودکار وظیفه (Task)' },
  { id: 'send_notification', label: 'ارسال اعلان لحظه‌ای درون‌برنامه‌ای' },
]

const PRESET_TEMPLATES = [
  {
    name: 'تکمیل نوبت ← صدور فاکتور + پیامک تشکر',
    description: 'به محض تکمیل نوبت توسط کارشناس، فاکتور صادر شده و پیامک تشکر برای مشتری ارسال می‌شود.',
    trigger_event: 'appointment.completed',
    actions: [
      { type: 'create_invoice' as const, config: { item_name: '{service_name}' } },
      {
        type: 'send_sms' as const,
        config: { message: '{customer_name} عزیز، از حضور شما سپاسگزاریم. فاکتور شما در پورتال مشتریان آماده است.' },
      },
    ],
  },
  {
    name: 'تماس بی‌پاسخ ← پیامک عذرخواهی + وظیفه پیگیری',
    description: 'برای تماس‌های از دست رفته بلافاصله وظیفه پیگیری برای منشی ایجاد و پیامک ارسال می‌کند.',
    trigger_event: 'call.missed',
    actions: [
      {
        type: 'create_task' as const,
        config: { title: 'تماس مجدد با {customer_name} ({phone})', priority: 'urgent', due_days: 0 },
      },
      {
        type: 'send_notification' as const,
        config: { title: 'تماس بی‌پاسخ نیازمند پیگیری', body: 'شماره {phone} تماس بی‌پاسخ داشت.', role: 'owner' },
      },
    ],
  },
  {
    name: 'پرداخت فاکتور ← نوبت پیگیری ۱۴ روز بعد + اعلان',
    description: 'پس از تسویه فاکتور، اعلان مالی ارسال شده و پیگیری رضایت مشتری زمان‌بندی می‌شود.',
    trigger_event: 'invoice.paid',
    actions: [
      {
        type: 'create_task' as const,
        config: { title: 'بررسی رضایت مشتری پس از تسویه {invoice_number}', priority: 'medium', due_days: 7 },
      },
      {
        type: 'send_notification' as const,
        config: { title: 'فاکتور {invoice_number} تسویه شد', body: 'مبلغ {amount} تومان دریافت گردید.', role: 'owner' },
      },
    ],
  },
]

export const WorkflowsPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'rules' | 'visual' | 'logs'>('rules')
  const [modalOpen, setModalOpen] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [triggerEvent, setTriggerEvent] = useState('appointment.completed')
  const [minAmount, setMinAmount] = useState('')
  const [actions, setActions] = useState<WorkflowAction[]>([
    { type: 'send_sms', config: { message: '{customer_name} گرامی، درخواست شما ثبت شد.' } },
  ])

  const { data, isLoading } = useQuery<{ workflows: AutomationWorkflow[]; logs: WorkflowLog[] }>({
    queryKey: ['automation-workflows'],
    queryFn: async () => {
      const res = await apiClient.get('/automation-workflows')
      return res.data
    },
  })

  const createMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await apiClient.post('/automation-workflows', payload)
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['automation-workflows'] })
      setModalOpen(false)
      setName('')
      setDescription('')
      notify.success(res.message || 'گردش کار با موفقیت فعال شد')
    },
    onError: () => notify.error('خطا در ذخیره گردش کار'),
  })

  const toggleMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.post(`/automation-workflows/${id}/toggle`)
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['automation-workflows'] })
      notify.info(res.message)
    },
  })

  const testMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.post(`/automation-workflows/${id}/test`)
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['automation-workflows'] })
      queryClient.invalidateQueries({ queryKey: ['tasks-list'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] })
      notify.success(res.message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/automation-workflows/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automation-workflows'] })
      notify.success('گردش کار حذف شد')
    },
  })

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const conditions = minAmount
      ? [{ field: 'amount', operator: 'gte', value: minAmount }]
      : []
    createMutation.mutate({
      name,
      description: description || null,
      trigger_event: triggerEvent,
      conditions,
      actions,
      is_active: true,
    })
  }

  const workflows = data?.workflows ?? []
  const logs = data?.logs ?? []

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BoltIcon className="h-6 w-6 text-blue-600" />
            موتور گردش کار هوشمند (Workflow Automation)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            روابط خودکار بین نوبت‌دهی، صدور و پرداخت فاکتور، پیامک، وظایف و اعلان‌ها بسازید.
          </p>
        </div>

        <Button variant="primary" onPress={() => setModalOpen(true)}>
          <PlusIcon className="h-4 w-4" />
          ساخت گردش کار جدید
        </Button>
      </div>

      {/* 1-Click Ready Templates */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {PRESET_TEMPLATES.map((tpl) => (
          <Card
            key={tpl.name}
            className="border border-blue-200/70 dark:border-blue-900/50 bg-blue-50/40 dark:bg-slate-900 rounded-2xl"
          >
            <Card.Content className="p-4 flex flex-col justify-between h-full space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                  <SparklesIcon className="h-4 w-4 text-blue-600 shrink-0" />
                  <span>{tpl.name}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
                  {tpl.description}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onPress={() =>
                  createMutation.mutate({
                    name: tpl.name,
                    description: tpl.description,
                    trigger_event: tpl.trigger_event,
                    actions: tpl.actions,
                    is_active: true,
                  })
                }
              >
                فعال‌سازی با ۱ کلیک
              </Button>
            </Card.Content>
          </Card>
        ))}
      </div>

      <LiquidTabBar
        layoutId="workflows-tab-bar"
        activeId={tab}
        onChange={(id) => setTab(id as 'rules' | 'visual' | 'logs')}
        items={[
          { id: 'rules', label: 'گردش کارهای فعال', badge: workflows.length },
          { id: 'visual', label: 'طراح گراف بصری و پرونده‌های زنده' },
          { id: 'logs', label: 'تاریخچه اجرای زنده', badge: logs.length },
        ]}
      />

      {tab === 'visual' ? (
        <StatefulWorkflowStudio workflows={workflows} />
      ) : tab === 'rules' ? (
        isLoading ? (
          <p className="text-xs text-slate-400 py-8 text-center">در حال بارگذاری گردش کارها...</p>
        ) : workflows.length === 0 ? (
          <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Card.Content className="p-10 text-center text-xs text-slate-400">
              هنوز گردش کاری ایجاد نشده است. از قالب‌های آماده بالا استفاده کنید یا یک گردش کار سفارشی بسازید.
            </Card.Content>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {workflows.map((wf) => (
              <Card
                key={wf.id}
                className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl"
              >
                <Card.Content className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {wf.name}
                      </h3>
                      {wf.description && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{wf.description}</p>
                      )}
                    </div>
                    <Switch
                      size="sm"
                      isSelected={wf.is_active}
                      onChange={() => toggleMutation.mutate(wf.id)}
                    >
                      <Switch.Content className="cursor-pointer">
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Switch.Content>
                    </Switch>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <Chip size="sm" variant="soft" color="accent">
                      محرک: {TRIGGERS.find((t) => t.id === wf.trigger_event)?.label || wf.trigger_event}
                    </Chip>
                    {wf.actions.map((a, i) => (
                      <Chip key={i} size="sm" variant="soft" color="success">
                        ← {ACTION_TYPES.find((t) => t.id === a.type)?.label || a.type}
                      </Chip>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <ClockIcon className="h-3.5 w-3.5" />
                      {toPersianDigits(wf.executions_count)} بار اجرا شده
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        isDisabled={testMutation.isPending}
                        onPress={() => testMutation.mutate(wf.id)}
                      >
                        <PlayIcon className="h-3.5 w-3.5 text-emerald-600" />
                        تست اجرا
                      </Button>
                      <DeleteButton
                        size="sm"
                        label="حذف"
                        confirmLabel="تایید؟"
                        onConfirm={() => deleteMutation.mutate(wf.id)}
                      />
                    </div>
                  </div>
                </Card.Content>
              </Card>
            ))}
          </div>
        )
      ) : (
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Card.Content className="p-0 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-bold">گردش کار</th>
                  <th className="px-4 py-3 font-bold">رویداد محرک</th>
                  <th className="px-4 py-3 font-bold">وضعیت</th>
                  <th className="px-4 py-3 font-bold">اکشن‌های اجراشده</th>
                  <th className="px-4 py-3 font-bold">زمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-bold">{log.workflow?.name || `#${log.workflow_id}`}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">{log.trigger_event}</td>
                    <td className="px-4 py-3">
                      <Chip
                        size="sm"
                        variant="soft"
                        color={log.status === 'success' ? 'success' : log.status === 'skipped' ? 'warning' : 'danger'}
                      >
                        {log.status}
                      </Chip>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-500">
                      {toPersianDigits(log.executed_actions?.length ?? 0)} اقدام
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-400">
                      {formatJalali(log.created_at, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card.Content>
        </Card>
      )}

      {/* Custom Workflow Builder Overlay */}
      <ResponsiveOverlay
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="طراحی گردش کار خودکار جدید"
        description="رویداد آغازگر، شرط اختیاری و زنجیره اقدامات خودکار را تعریف نمایید."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              نام گردش کار *
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً صدور فاکتور و پیامک پس از اتمام ویزیت"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                ۱. رویداد آغازگر (Trigger)
              </label>
              <Select
                value={triggerEvent}
                onChange={(e) => setTriggerEvent(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
              >
                {TRIGGERS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                ۲. شرط حداقل مبلغ (اختیاری - تومان)
              </label>
              <input
                type="number"
                dir="ltr"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder="مثلاً 1000000"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
              />
            </div>
          </div>

          {/* Actions Chain */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                ۳. اقدامات زنجیره‌ای (Actions)
              </label>
              <Button
                size="sm"
                variant="secondary"
                onPress={() =>
                  setActions((prev) => [
                    ...prev,
                    { type: 'create_task', config: { title: 'پیگیری {customer_name}', priority: 'high' } },
                  ])
                }
              >
                <PlusIcon className="h-3.5 w-3.5" />
                افزودن اکشن
              </Button>
            </div>

            {actions.map((act, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Select
                    value={act.type}
                    onChange={(e) => {
                      const nextType = e.target.value as WorkflowAction['type']
                      setActions((prev) =>
                        prev.map((item, i) => (i === idx ? { type: nextType, config: {} } : item))
                      )
                    }}
                    className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold"
                  >
                    {ACTION_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                  {actions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setActions((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs font-bold text-rose-500 px-2 cursor-pointer"
                    >
                      حذف
                    </button>
                  )}
                </div>

                {act.type === 'send_sms' && (
                  <input
                    type="text"
                    value={act.config.message || ''}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, config: { ...item.config, message: e.target.value } } : item
                        )
                      )
                    }
                    placeholder="متن پیامک (متغیرها: {customer_name}, {amount}, {invoice_number})"
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                  />
                )}

                {act.type === 'create_task' && (
                  <input
                    type="text"
                    value={act.config.title || ''}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, config: { ...item.config, title: e.target.value } } : item
                        )
                      )
                    }
                    placeholder="عنوان وظیفه خودکار (مثلاً پیگیری {customer_name})"
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onPress={() => setModalOpen(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              variant="primary"
              isDisabled={createMutation.isPending || !name.trim()}
            >
              {createMutation.isPending ? 'در حال ثبت...' : 'ذخیره و فعال‌سازی'}
            </Button>
          </div>
        </form>
      </ResponsiveOverlay>
    </div>
  )
}
