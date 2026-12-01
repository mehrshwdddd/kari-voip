import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import { BellIcon, CheckIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'
import { DeleteButton } from '../../../components/devigner/DeleteButton'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { notify } from '../../../lib/notify'
import { formatJalali } from '../../../lib/jalali'
import { cn } from '../../../lib/utils'
import { NotificationPreferencesAndBroadcast } from '../../../components/notifications/NotificationPreferencesAndBroadcast'

interface NotificationRecord {
  id: number
  category: string
  title: string
  body?: string | null
  action_url?: string | null
  read_at?: string | null
  created_at: string
}

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery<{
    unread_count: number
    notifications: { data: NotificationRecord[]; current_page: number; last_page: number; total: number }
  }>({
    queryKey: ['notifications-list', category, page],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('page', String(page))
      if (category !== 'all') params.append('category', category)
      const res = await apiClient.get(`/notifications?${params.toString()}`)
      return res.data
    },
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiClient.post(`/notifications/${id}/read`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    },
  })

  const markAllMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/notifications/read-all')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
      notify.success('تمامی اعلان‌ها خوانده شدند')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/notifications/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    },
  })

  const items = data?.notifications?.data ?? []

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BellIcon className="h-6 w-6 text-blue-600" />
            مرکز اعلان‌های هوشمند (Notifications)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            رویدادهای زنده مرکز تماس، ارجاع وظایف، پرداخت فاکتورها و اجرای گردش کارها
          </p>
        </div>

        <Button
          size="sm"
          variant="secondary"
          isDisabled={!data?.unread_count || markAllMutation.isPending}
          onPress={() => markAllMutation.mutate()}
        >
          <CheckIcon className="h-4 w-4 text-emerald-600" />
          علامت‌گذاری همه به عنوان خوانده‌شده
        </Button>
      </div>

      <LiquidTabBar
        layoutId="notifications-cat-tabs"
        activeId={category}
        onChange={(id) => {
          setCategory(id)
          setPage(1)
        }}
        items={[
          { id: 'all', label: 'همه اعلان‌ها', badge: data?.unread_count },
          { id: 'task', label: 'وظایف' },
          { id: 'workflow', label: 'گردش کار' },
          { id: 'billing', label: 'مالی و فاکتور' },
          { id: 'call', label: 'تماس‌ها' },
          { id: 'settings_broadcast', label: 'ساعات سکوت و اطلاعیه همگانی' },
        ]}
      />

      {category === 'settings_broadcast' ? (
        <NotificationPreferencesAndBroadcast />
      ) : (
      <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        <Card.Content className="p-0">
          {isLoading ? (
            <p className="py-10 text-center text-xs text-slate-400">در حال بارگذاری اعلان‌ها...</p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">اعلانی در این دسته وجود ندارد.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 transition-colors',
                    !n.read_at && 'bg-blue-50/40 dark:bg-blue-950/20'
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!n.read_at && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {n.title}
                      </span>
                      <Chip size="sm" variant="soft" color="accent">
                        {n.category}
                      </Chip>
                    </div>
                    {n.body && <p className="text-xs text-slate-500">{n.body}</p>}
                    <div className="text-[10px] text-slate-400">{formatJalali(n.created_at, true)}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {n.action_url && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() => {
                          if (!n.read_at) markReadMutation.mutate(n.id)
                          navigate(n.action_url!)
                        }}
                      >
                        مشاهده
                      </Button>
                    )}
                    {!n.read_at && (
                      <Button size="sm" variant="ghost" onPress={() => markReadMutation.mutate(n.id)}>
                        خواندم
                      </Button>
                    )}
                    <DeleteButton
                      size="sm"
                      label="حذف"
                      confirmLabel="تایید؟"
                      onConfirm={() => deleteMutation.mutate(n.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <PaginationBar
            currentPage={data?.notifications?.current_page ?? page}
            lastPage={data?.notifications?.last_page ?? 1}
            total={data?.notifications?.total}
            onPageChange={setPage}
          />
        </Card.Content>
      </Card>
      )}
    </div>
  )
}
