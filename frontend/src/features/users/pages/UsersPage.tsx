import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, Card, Chip } from '@heroui/react'
import {
  PlusIcon,
  UserIcon,
  ShieldCheckIcon,
  KeyIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { ResponsiveDataView, type DataColumn } from '../../../design-system/ResponsiveDataView'
import { ResponsiveOverlay } from '../../../design-system/ResponsiveOverlay'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { ResponsiveFilterBar } from '../../../components/ui/ResponsiveFilterBar'
import { EmptyState } from '../../../components/ui/EmptyState'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { PersianPasswordInput } from '../../../components/vibefarsi/PersianPasswordInput'
import { toPersianDigits } from '../../../lib/numerals'
import { fa } from '../../../i18n/fa'
import { cn } from '../../../lib/utils'
import type { User as UserType, Branch, PaginatedResponse } from '../../../types'

const ROLE_LABELS: Record<string, string> = {
  owner: 'مدیر ارشد (مالک)',
  branch_manager: 'مدیر شعبه',
  receptionist: 'منشی / اپراتور',
  call_agent: 'کارشناس تماس',
  sales_agent: 'کارشناس فروش',
  accountant: 'حسابدار',
  marketing: 'بازاریابی',
  developer: 'توسعه‌دهنده',
}

function extractRoleName(roleEntry: unknown): string {
  if (!roleEntry) return 'receptionist'
  if (typeof roleEntry === 'string') return roleEntry
  if (typeof roleEntry === 'object' && 'name' in roleEntry && typeof (roleEntry as { name: unknown }).name === 'string') {
    return (roleEntry as { name: string }).name
  }
  return 'receptionist'
}

export const UsersPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users')
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [page, setPage] = useState(1)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [branchId, setBranchId] = useState('')
  const [role, setRole] = useState('receptionist')
  const [error, setError] = useState<string | null>(null)

  const { data: usersData, isLoading } = useQuery<PaginatedResponse<UserType>>({
    queryKey: ['users-list', search, branchFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('page', String(page))
      if (search) params.append('search', search)
      if (branchFilter) params.append('branch_id', branchFilter)
      const res = await apiClient.get(`/users?${params.toString()}`)
      return res.data
    },
  })

  const { data: branchesData } = useQuery<{ branches: Branch[] }>({
    queryKey: ['branches-select'],
    queryFn: async () => {
      const res = await apiClient.get('/branches')
      return res.data
    },
  })

  const { data: rolesData } = useQuery<{
    roles?: Array<{ id: number; name: string; permissions?: Array<{ id: number; name: string }> }>
  }>({
    queryKey: ['roles-matrix'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/roles')
        return res.data
      } catch {
        return { roles: [] }
      }
    },
    enabled: activeTab === 'roles',
  })

  const createMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await apiClient.post('/users', payload)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-list'] })
      setIsModalOpen(false)
      setName('')
      setEmail('')
      setPhone('')
      setPassword('')
    },
    onError: (err: any) => {
      setError(
        err.response?.data?.errors?.email?.[0] ||
          err.response?.data?.errors?.phone?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    createMutation.mutate({
      name,
      email,
      phone: phone || null,
      password,
      role,
      branch_id: branchId ? parseInt(branchId, 10) : null,
      status: 'active',
    })
  }

  const users = usersData?.data || []

  const columns: DataColumn<UserType>[] = [
    {
      key: 'user',
      label: 'کاربر',
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar size="sm" color="accent">
            <Avatar.Fallback className="text-xs font-bold">
              {(u.name || 'ک').slice(0, 1)}
            </Avatar.Fallback>
          </Avatar>
          <div>
            <div className="font-bold text-slate-900 dark:text-slate-100">{u.name}</div>
            <div className="text-[11px] text-slate-400">{u.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'نقش سازمانی',
      render: (u) => {
        const roleKey = extractRoleName(u.roles?.[0])
        return (
          <Chip size="sm" variant="soft" color="accent">
            {ROLE_LABELS[roleKey] || roleKey}
          </Chip>
        )
      },
    },
    {
      key: 'branch',
      label: 'شعبه',
      render: (u) => (
        <span className="text-slate-600 dark:text-slate-300">
          {u.branch?.name || 'دفتر مرکزی'}
        </span>
      ),
    },
    {
      key: 'phone',
      label: 'موبایل',
      render: (u) => (
        <span className="font-bold text-slate-700 dark:text-slate-200" dir="ltr">
          {u.phone ? toPersianDigits(u.phone) : '-'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'وضعیت',
      render: (u) => (
        <Chip size="sm" variant="soft" color={u.status === 'active' ? 'success' : 'danger'}>
          {u.status === 'active' ? 'فعال' : 'غیرفعال'}
        </Chip>
      ),
    },
  ]

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">
            {fa.users.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{fa.users.subtitle}</p>
        </div>

        <Button
          variant="primary"
          onPress={() => {
            setError(null)
            setIsModalOpen(true)
          }}
        >
          <PlusIcon className="h-4 w-4" />
          {fa.users.addNew}
        </Button>
      </div>

      {/* Tabs: Users vs Roles & Permissions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={cn(
            'flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer',
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          )}
        >
          <UserIcon className="h-4 w-4" />
          <span>لیست پرسنل و اپراتورها</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={cn(
            'flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer',
            activeTab === 'roles'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          )}
        >
          <ShieldCheckIcon className="h-4 w-4" />
          <span>نقش‌ها و سطوح دسترسی (RBAC)</span>
        </button>
      </div>

      {activeTab === 'users' ? (
        <>
          <ResponsiveFilterBar
            searchValue={search}
            onSearchChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            searchPlaceholder="جستجوی کاربر با نام، ایمیل یا شماره موبایل..."
            activeFilterCount={Number(Boolean(branchFilter))}
            onClearFilters={() => {
              setBranchFilter('')
              setPage(1)
            }}
          >
            <select
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value)
                setPage(1)
              }}
              className="w-full sm:w-auto min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
            >
              <option value="">همه شعب</option>
              {(branchesData?.branches ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </ResponsiveFilterBar>

          <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Card.Content className="p-0 sm:p-2">
              <ResponsiveDataView
                ariaLabel="لیست کاربران و سطوح دسترسی"
                items={users}
                columns={columns}
                isLoading={isLoading}
                emptyState={
                  <EmptyState
                    title="کاربری یافت نشد"
                    description="اولین کارشناس یا اپراتور سیستم را تعریف کنید."
                    actionLabel={fa.users.addNew}
                    onAction={() => setIsModalOpen(true)}
                  />
                }
                renderMobileCard={(u) => {
                  const roleKey = extractRoleName(u.roles?.[0])
                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm" color="accent">
                            <Avatar.Fallback className="text-xs font-bold">
                              {(u.name || 'ک').slice(0, 1)}
                            </Avatar.Fallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {u.name}
                            </div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </div>
                        </div>
                        <Chip size="sm" variant="soft" color="accent">
                          {ROLE_LABELS[roleKey] || roleKey}
                        </Chip>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                        <span>{u.branch?.name || 'دفتر مرکزی'}</span>
                        <span dir="ltr">{u.phone ? toPersianDigits(u.phone) : '-'}</span>
                      </div>
                    </div>
                  )
                }}
              />

              <PaginationBar
                currentPage={usersData?.current_page ?? page}
                lastPage={usersData?.last_page ?? 1}
                total={usersData?.total}
                onPageChange={setPage}
              />
            </Card.Content>
          </Card>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(ROLE_LABELS).map(([roleKey, roleTitle]) => {
            const dbRole = rolesData?.roles?.find((r) => r.name === roleKey)
            return (
              <Card
                key={roleKey}
                className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <Card.Content className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <KeyIcon className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        {roleTitle}
                      </span>
                    </div>
                    <Chip size="sm" variant="soft" color="accent">
                      {roleKey}
                    </Chip>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {dbRole?.permissions?.length
                      ? `${toPersianDigits(dbRole.permissions.length)} مجوز فعال سیستمی`
                      : 'محافظت‌شده با Policy و Gate در هسته بک‌اند'}
                  </p>
                </Card.Content>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create User Modal (Bottom Sheet on Mobile, VibeFarsi Inputs) */}
      <ResponsiveOverlay
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={fa.users.addNew}
        description="مشخصات کارشناس یا منشی جدید را با اعتبارسنجی استاندارد وارد فرمایید."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs font-bold text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام و نام خانوادگی *
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                ایمیل سازمانی *
              </label>
              <input
                required
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <IranianIdentityInput
              kind="mobile"
              label="شماره موبایل"
              value={phone}
              onChange={setPhone}
            />

            <PersianPasswordInput
              label="رمز عبور اولیه"
              value={password}
              onChange={setPassword}
              showStrength
              required
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                نقش کاربری
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
              >
                {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                شعبه فعالیت
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
              >
                <option value="">دفتر مرکزی</option>
                {(branchesData?.branches ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onPress={() => setIsModalOpen(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              variant="primary"
              isDisabled={createMutation.isPending || !name || !email || !password}
            >
              {createMutation.isPending ? 'در حال ثبت...' : 'ایجاد حساب کاربری'}
            </Button>
          </div>
        </form>
      </ResponsiveOverlay>
    </div>
  )
}
