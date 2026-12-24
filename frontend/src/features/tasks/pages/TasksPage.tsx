import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import {
  ClipboardDocumentCheckIcon,
  PlusIcon,
  CheckCircleIcon,
  ClockIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { ResponsiveOverlay } from '../../../design-system/ResponsiveOverlay'
import { ResponsiveFilterBar } from '../../../components/ui/ResponsiveFilterBar'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'
import { JalaliDatePicker } from '../../../components/vibefarsi/JalaliDatePicker'
import { DeleteButton } from '../../../components/devigner/DeleteButton'
import { notify } from '../../../lib/notify'
import { toPersianDigits } from '../../../lib/numerals'
import { formatJalali } from '../../../lib/jalali'
import { Select } from '../../../components/ui/Select'

interface TaskItem {
  id: number
  title: string
  description?: string | null
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'cancelled'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  due_at?: string | null
  assignee?: { id: number; name: string }
  contact?: { id: number; first_name: string; last_name?: string; phone_primary?: string }
  checklist?: Array<{ text: string; done: boolean }>
}

const COLUMNS: Array<{ key: TaskItem['status']; title: string; accent: string }> = [
  { key: 'todo', title: 'در صف انجام', accent: 'border-slate-300 dark:border-slate-700' },
  { key: 'in_progress', title: 'در حال پیگیری', accent: 'border-blue-400/60' },
  { key: 'review', title: 'منتظر تایید', accent: 'border-amber-400/60' },
  { key: 'done', title: 'تکمیل شده', accent: 'border-emerald-400/60' },
]

const PRIORITY_MAP: Record<TaskItem['priority'], { label: string; color: 'danger' | 'warning' | 'accent' | 'default' }> = {
  urgent: { label: 'فوری', color: 'danger' },
  high: { label: 'بالا', color: 'warning' },
  medium: { label: 'متوسط', color: 'accent' },
  low: { label: 'عادی', color: 'default' },
}

export const TasksPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban')
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [mineOnly, setMineOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskItem['priority']>('medium')
  const [dueDate, setDueDate] = useState('')

  const { data, isLoading } = useQuery<{
    data: TaskItem[]
    current_page: number
    last_page: number
    total: number
  }>({
    queryKey: ['tasks-list', search, priorityFilter, mineOnly, page],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('page', String(page))
      if (search) params.append('search', search)
      if (priorityFilter) params.append('priority', priorityFilter)
      if (mineOnly) params.append('mine', '1')
      const res = await apiClient.get(`/tasks?${params.toString()}`)
      return res.data
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/tasks', {
        title,
        description: description || null,
        priority,
        due_at: dueDate ? `${dueDate} 18:00:00` : null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks-list'] })
      setModalOpen(false)
      setTitle('')
      setDescription('')
      setDueDate('')
      notify.success('وظیفه جدید ثبت شد')
    },
  })

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: TaskItem['status'] }) => {
      const res = await apiClient.put(`/tasks/${id}`, { status })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks-list'] })
      notify.info('وضعیت وظیفه به‌روزرسانی شد')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/tasks/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks-list'] })
      notify.success('وظیفه حذف شد')
    },
  })

  const tasks = data?.data ?? []

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardDocumentCheckIcon className="h-6 w-6 text-blue-600" />
            مدیریت وظایف و پیگیری‌ها (Tasks)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            پیگیری مشتریان، کارهای تیمی و وظایف خودکار ایجادشده از گردش کارها
          </p>
        </div>
        <Button variant="primary" onPress={() => setModalOpen(true)}>
          <PlusIcon className="h-4 w-4" />
          ثبت وظیفه جدید
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <LiquidTabBar
          layoutId="tasks-view-tabs"
          activeId={viewMode}
          onChange={(id) => setViewMode(id as 'kanban' | 'list')}
          items={[
            { id: 'kanban', label: 'بورد کانبان', badge: tasks.length },
            { id: 'list', label: 'نمای جدولی' },
          ]}
        />

        <Button
          size="sm"
          variant={mineOnly ? 'primary' : 'secondary'}
          onPress={() => setMineOnly((v) => !v)}
        >
          <UserIcon className="h-4 w-4" />
          {mineOnly ? 'فقط وظایف من (فعال)' : 'نمایش همه وظایف تیم'}
        </Button>
      </div>

      <ResponsiveFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder="جستجو در عنوان و شرح وظایف..."
        activeFilterCount={Number(Boolean(priorityFilter))}
        onClearFilters={() => setPriorityFilter('')}
      >
        <Select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="w-full sm:w-auto min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
        >
          <option value="">همه اولویت‌ها</option>
          <option value="urgent">فوری</option>
          <option value="high">بالا</option>
          <option value="medium">متوسط</option>
          <option value="low">عادی</option>
        </Select>
      </ResponsiveFilterBar>

      {isLoading ? (
        <p className="py-10 text-center text-xs text-slate-400">در حال بارگذاری وظایف...</p>
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key)
            return (
              <div
                key={col.key}
                className={`rounded-2xl border ${col.accent} bg-slate-50/70 dark:bg-slate-900/60 p-3 space-y-3`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-slate-800">
                  <span className="text-xs font-black text-slate-800 dark:text-white">
                    {col.title}
                  </span>
                  <Chip size="sm" variant="soft" color="accent">
                    {toPersianDigits(colTasks.length)}
                  </Chip>
                </div>

                {colTasks.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-slate-400">خالی</p>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((t) => (
                      <Card
                        key={t.id}
                        className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl"
                      >
                        <Card.Content className="p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white leading-5">
                              {t.title}
                            </span>
                            <Chip size="sm" variant="soft" color={PRIORITY_MAP[t.priority].color}>
                              {PRIORITY_MAP[t.priority].label}
                            </Chip>
                          </div>

                          {t.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-2">{t.description}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                            {t.assignee && <span>مسئول: {t.assignee.name}</span>}
                            {t.due_at && (
                              <span className="flex items-center gap-0.5 text-amber-600 font-bold">
                                <ClockIcon className="h-3 w-3" />
                                {formatJalali(t.due_at)}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 gap-1">
                            {t.status !== 'done' ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onPress={() =>
                                  updateStatusMutation.mutate({
                                    id: t.id,
                                    status: t.status === 'todo' ? 'in_progress' : 'done',
                                  })
                                }
                              >
                                <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600" />
                                {t.status === 'todo' ? 'شروع' : 'تکمیل'}
                              </Button>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-600">انجام شد</span>
                            )}

                            <DeleteButton
                              size="sm"
                              label="حذف"
                              confirmLabel="تایید؟"
                              onConfirm={() => deleteMutation.mutate(t.id)}
                            />
                          </div>
                        </Card.Content>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Card.Content className="p-0 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-bold">عنوان</th>
                  <th className="px-4 py-3 font-bold">اولویت</th>
                  <th className="px-4 py-3 font-bold">وضعیت</th>
                  <th className="px-4 py-3 font-bold">مسئول</th>
                  <th className="px-4 py-3 font-bold">سررسید</th>
                  <th className="px-4 py-3 font-bold text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-bold">{t.title}</td>
                    <td className="px-4 py-3">
                      <Chip size="sm" variant="soft" color={PRIORITY_MAP[t.priority].color}>
                        {PRIORITY_MAP[t.priority].label}
                      </Chip>
                    </td>
                    <td className="px-4 py-3">{COLUMNS.find((c) => c.key === t.status)?.title || t.status}</td>
                    <td className="px-4 py-3">{t.assignee?.name || '-'}</td>
                    <td className="px-4 py-3 text-[11px] text-slate-400">
                      {t.due_at ? formatJalali(t.due_at) : '-'}
                    </td>
                    <td className="px-4 py-3 text-left">
                      <DeleteButton
                        size="sm"
                        label="حذف"
                        confirmLabel="تایید؟"
                        onConfirm={() => deleteMutation.mutate(t.id)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar
              currentPage={data?.current_page ?? page}
              lastPage={data?.last_page ?? 1}
              total={data?.total}
              onPageChange={setPage}
            />
          </Card.Content>
        </Card>
      )}

      <ResponsiveOverlay
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="ثبت وظیفه و پیگیری جدید"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createMutation.mutate()
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              عنوان وظیفه *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً تماس پیگیری با مشتری جهت تسویه فاکتور"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                اولویت
              </label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
              >
                <option value="low">عادی</option>
                <option value="medium">متوسط</option>
                <option value="high">بالا</option>
                <option value="urgent">فوری</option>
              </Select>
            </div>

            <JalaliDatePicker label="تاریخ سررسید شمسی" value={dueDate} onChange={setDueDate} />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              توضیحات
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onPress={() => setModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" isDisabled={createMutation.isPending || !title.trim()}>
              {createMutation.isPending ? 'در حال ثبت...' : 'ذخیره وظیفه'}
            </Button>
          </div>
        </form>
      </ResponsiveOverlay>
    </div>
  )
}
