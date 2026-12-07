import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Switch } from '@heroui/react'
import { PlusIcon, TagIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { LiquidTabBar } from '../uiarc/LiquidTabBar'
import { DeleteButton } from '../devigner/DeleteButton'
import { notify } from '../../lib/notify'

interface CustomStatus {
  id: number
  entity_type: 'appointment' | 'invoice' | 'task' | 'lead'
  name: string
  slug: string
  color: string
  sort_order: number
  is_default: boolean
  is_final: boolean
  locks_record: boolean
  converts_proforma: boolean
  cancels_scheduled_sms: boolean
  allowed_role_ids?: number[] | null
}

export const StatusBuilderStudio: React.FC = () => {
  const queryClient = useQueryClient()
  const [entityType, setEntityType] = useState<'appointment' | 'invoice' | 'task' | 'lead'>('appointment')
  const [name, setName] = useState('')
  const [color, setColor] = useState('#2563eb')
  const [isDefault, setIsDefault] = useState(false)
  const [isFinal, setIsFinal] = useState(false)
  const [locksRecord, setLocksRecord] = useState(false)
  const [convertsProforma, setConvertsProforma] = useState(false)
  const [cancelsSms, setCancelsSms] = useState(false)

  const { data } = useQuery<{ statuses: CustomStatus[] }>({
    queryKey: ['custom-statuses', entityType],
    queryFn: async () => {
      const res = await apiClient.get(`/custom-statuses?entity_type=${entityType}`)
      return res.data
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/custom-statuses', {
        entity_type: entityType,
        name,
        color,
        is_default: isDefault,
        is_final: isFinal,
        locks_record: locksRecord,
        converts_proforma: convertsProforma,
        cancels_scheduled_sms: cancelsSms,
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['custom-statuses'] })
      setName('')
      setIsDefault(false)
      setIsFinal(false)
      setLocksRecord(false)
      setConvertsProforma(false)
      setCancelsSms(false)
      notify.success(res.message || 'وضعیت جدید ثبت شد')
    },
    onError: () => notify.error('خطا در ایجاد وضعیت'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.delete(`/custom-statuses/${id}`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-statuses'] })
      notify.success('وضعیت حذف شد')
    },
  })

  const statuses = data?.statuses ?? []

  return (
    <div className="space-y-5" dir="rtl">
      <div>
        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <TagIcon className="h-4 w-4 text-blue-600" />
          موتور وضعیت‌ساز پویا (Status Builder)
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          وضعیت‌های دلخواه با رنگ، قفل سند، تبدیل خودکار پیش‌فاکتور و لغو پیامک‌های صف برای هر ماژول تعریف کنید.
        </p>
      </div>

      <LiquidTabBar
        layoutId="status-builder-entity-tabs"
        activeId={entityType}
        onChange={(id) => setEntityType(id as typeof entityType)}
        items={[
          { id: 'appointment', label: 'وضعیت‌های نوبت‌دهی' },
          { id: 'invoice', label: 'وضعیت‌های فاکتور و پیش‌فاکتور' },
          { id: 'task', label: 'وضعیت‌های وظایف' },
          { id: 'lead', label: 'وضعیت‌های مشتری/سرنخ' },
        ]}
      />

      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="sm:col-span-2 space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              عنوان وضعیت جدید *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً در انتظار تایید مالی یا پذیرش‌شده در سالن"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              رنگ نشانگر
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-12 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                isDisabled={!name.trim() || createMutation.isPending}
                onPress={() => createMutation.mutate()}
              >
                <PlusIcon className="h-4 w-4" />
                افزودن
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <Switch size="sm" isSelected={isDefault} onChange={setIsDefault}>
              <Switch.Content className="cursor-pointer">
                <Switch.Control><Switch.Thumb /></Switch.Control>
              </Switch.Content>
            </Switch>
            <span>وضعیت پیش‌فرض</span>
          </div>
          <div className="flex items-center gap-2">
            <Switch size="sm" isSelected={isFinal} onChange={setIsFinal}>
              <Switch.Content className="cursor-pointer">
                <Switch.Control><Switch.Thumb /></Switch.Control>
              </Switch.Content>
            </Switch>
            <span>وضعیت پایانی</span>
          </div>
          <div className="flex items-center gap-2">
            <Switch size="sm" isSelected={locksRecord} onChange={setLocksRecord}>
              <Switch.Content className="cursor-pointer">
                <Switch.Control><Switch.Thumb /></Switch.Control>
              </Switch.Content>
            </Switch>
            <span>قفل ویرایش سند</span>
          </div>
          {entityType === 'invoice' && (
            <div className="flex items-center gap-2">
              <Switch size="sm" isSelected={convertsProforma} onChange={setConvertsProforma}>
                <Switch.Content className="cursor-pointer">
                  <Switch.Control><Switch.Thumb /></Switch.Control>
                </Switch.Content>
              </Switch>
              <span>تبدیل خودکار پیش‌فاکتور به فاکتور</span>
            </div>
          )}
          {entityType === 'appointment' && (
            <div className="flex items-center gap-2">
              <Switch size="sm" isSelected={cancelsSms} onChange={setCancelsSms}>
                <Switch.Content className="cursor-pointer">
                  <Switch.Control><Switch.Thumb /></Switch.Control>
                </Switch.Content>
              </Switch>
              <span>لغو خودکار پیامک‌های یادآوری</span>
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {statuses.map((st) => (
          <Card key={st.id} className="p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-4 w-4 rounded-full shrink-0 ring-2 ring-offset-1 ring-slate-200 dark:ring-slate-700"
                style={{ backgroundColor: st.color }}
              />
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-900 dark:text-white truncate">{st.name}</div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {st.is_default && <Chip size="sm" variant="soft" color="accent">پیش‌فرض</Chip>}
                  {st.locks_record && <Chip size="sm" variant="soft" color="warning">قفل سند</Chip>}
                  {st.converts_proforma && <Chip size="sm" variant="soft" color="success">تبدیل فاکتور</Chip>}
                  {st.cancels_scheduled_sms && <Chip size="sm" variant="soft" color="danger">لغو پیامک</Chip>}
                </div>
              </div>
            </div>
            <DeleteButton
              label=""
              confirmLabel="حذف؟"
              onConfirm={() => deleteMutation.mutate(st.id)}
            />
          </Card>
        ))}
        {statuses.length === 0 && (
          <div className="col-span-full text-center py-8 text-xs text-slate-400">
            هنوز وضعیت سفارشی برای این بخش ثبت نشده است.
          </div>
        )}
      </div>
    </div>
  )
}
