import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, Card, Chip, Switch } from '@heroui/react'
import {
  PlusIcon,
  UserIcon,
  ShieldCheckIcon,
  KeyIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { ResponsiveDataView, type DataColumn } from '../../../design-system/ResponsiveDataView'
import { ResponsiveOverlay } from '../../../design-system/ResponsiveOverlay'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { ResponsiveFilterBar } from '../../../components/ui/ResponsiveFilterBar'
import { EmptyState } from '../../../components/ui/EmptyState'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { PersianPasswordInput } from '../../../components/vibefarsi/PersianPasswordInput'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'
import { DeleteButton } from '../../../components/devigner/DeleteButton'
import { notify } from '../../../lib/notify'
import { toPersianDigits } from '../../../lib/numerals'
import { fa } from '../../../i18n/fa'
import type { User as UserType, Branch, PaginatedResponse } from '../../../types'
import { Select } from '../../../components/ui/Select'

interface RoleItem {
  id: number
  name: string
  label: string
  description?: string | null
  is_system?: boolean
  users_count?: number
  permissions: string[]
}

const MODULE_TITLES: Record<string, string> = {
  contacts: 'مشتریان و CRM',
  calls: 'تماس‌ها و ضبط صدا',
  campaigns: 'کمپین‌های صوتی',
  appointments: 'نوبت‌دهی و تقویم',
  invoices: 'فاکتورها و مالی',
  messages: 'پیامک و اطلاع‌رسانی',
  reports: 'گزارش‌ها و آمار',
  users: 'کاربران و نقش‌ها',
  branches: 'مدیریت شعب',
  settings: 'تنظیمات سیستم',
  general: 'مجوزهای عمومی',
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

  // User Form
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [branchId, setBranchId] = useState('')
  const [role, setRole] = useState('receptionist')
  const [error, setError] = useState<string | null>(null)

  // Custom Role Form (Enterprise v4.0 Data-Scope RBAC)
  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null)
  const [roleDisplayName, setRoleDisplayName] = useState('')
  const [roleSlug, setRoleSlug] = useState('')
  const [roleDescription, setRoleDescription] = useState('')
  const [roleMaxDiscount, setRoleMaxDiscount] = useState('20')
  const [roleDataScopes, setRoleDataScopes] = useState<Record<string, string>>({})
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])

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

  const { data: rolesData } = useQuery<{ roles: RoleItem[] }>({
    queryKey: ['roles-matrix'],
    queryFn: async () => {
      const res = await apiClient.get('/roles')
      return res.data
    },
  })

  const { data: permsData } = useQuery<{
    permissions: string[]
    grouped?: Record<string, string[]>
    catalog?: Record<string, { title: string; supports_scope: boolean; items: Record<string, string> }>
  }>({
    queryKey: ['permissions-matrix'],
    queryFn: async () => {
      const res = await apiClient.get('/permissions')
      return res.data
    },
  })

  const rolesList = rolesData?.roles ?? []
  const catalogData = permsData?.catalog ?? {}
  const groupedPerms: Record<string, string[]> =
    Object.keys(catalogData).length > 0
      ? Object.fromEntries(Object.entries(catalogData).map(([k, v]) => [k, Object.keys(v.items)]))
      : permsData?.grouped ?? {
          general: permsData?.permissions ?? [],
        }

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
      notify.success('کاربر جدید با موفقیت ایجاد شد')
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

  const saveRoleMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        display_name: roleDisplayName,
        description: roleDescription || null,
        max_discount_percent: Number(roleMaxDiscount || 0),
        data_scopes: roleDataScopes,
        permissions: selectedPermissions,
      }
      if (editingRole) {
        const res = await apiClient.put(`/roles/${editingRole.id}`, payload)
        return res.data
      }
      const res = await apiClient.post('/roles', {
        ...payload,
        name: roleSlug.trim() || undefined,
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['roles-matrix'] })
      setRoleModalOpen(false)
      setEditingRole(null)
      notify.success(res.message || 'نقش با موفقیت ذخیره شد')
    },
    onError: (err: any) => {
      notify.error(err.response?.data?.message || 'خطا در ذخیره نقش')
    },
  })

  const deleteRoleMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.delete(`/roles/${id}`)
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['roles-matrix'] })
      notify.success(res.message || 'نقش حذف شد')
    },
    onError: (err: any) => {
      notify.error(err.response?.data?.message || 'امکان حذف این نقش وجود ندارد')
    },
  })

  const openCreateRole = () => {
    setEditingRole(null)
    setRoleDisplayName('')
    setRoleSlug('')
    setRoleDescription('')
    setRoleMaxDiscount('20')
    setRoleDataScopes({ contacts: 'branch', appointments: 'branch', invoices: 'own', tasks: 'assigned' })
    setSelectedPermissions([])
    setRoleModalOpen(true)
  }

  const openEditRole = (r: RoleItem & { max_discount_percent?: number; data_scopes?: Record<string, string> }) => {
    setEditingRole(r)
    setRoleDisplayName(r.label)
    setRoleSlug(r.name)
    setRoleDescription(r.description || '')
    setRoleMaxDiscount(String(r.max_discount_percent ?? 100))
    setRoleDataScopes(r.data_scopes ?? {})
    setSelectedPermissions(r.permissions || [])
    setRoleModalOpen(true)
  }

  const togglePerm = (perm: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    )
  }

  const toggleGroupPerms = (perms: string[]) => {
    const allSelected = perms.every((p) => selectedPermissions.includes(p))
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((p) => !perms.includes(p)))
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...perms])))
    }
  }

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

  const getRoleLabel = (key: string) =>
    rolesList.find((r) => r.name === key)?.label || key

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
            {getRoleLabel(roleKey)}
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">
            {fa.users.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{fa.users.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'roles' ? (
            <Button variant="primary" onPress={openCreateRole}>
              <PlusIcon className="h-4 w-4" />
              ساخت نقش دلخواه جدید
            </Button>
          ) : (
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
          )}
        </div>
      </div>

      {/* LiquidTabBar for Users vs Custom RBAC */}
      <LiquidTabBar
        layoutId="users-rbac-tabs"
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as 'users' | 'roles')}
        items={[
          { id: 'users', label: 'لیست پرسنل و اپراتورها', icon: <UserIcon className="h-4 w-4" /> },
          {
            id: 'roles',
            label: 'نقش‌های دلخواه و ماتریس دسترسی',
            icon: <ShieldCheckIcon className="h-4 w-4" />,
            badge: rolesList.length,
          },
        ]}
      />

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
            <Select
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
            </Select>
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
                          {getRoleLabel(roleKey)}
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
          {rolesList.map((r) => (
            <Card
              key={r.id}
              className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl"
            >
              <Card.Content className="p-5 flex flex-col justify-between h-full space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                        <KeyIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-black text-slate-900 dark:text-white">
                          {r.label}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">{r.name}</div>
                      </div>
                    </div>
                    <Chip size="sm" variant="soft" color={r.is_system ? 'warning' : 'success'}>
                      {r.is_system ? 'سیستمی' : 'سفارشی'}
                    </Chip>
                  </div>

                  {r.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.description}</p>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>تعداد مجوزها: {toPersianDigits(r.permissions?.length ?? 0)}</span>
                    <span>کاربران متصل: {toPersianDigits(r.users_count ?? 0)}</span>
                  </div>
                </div>

                {r.name !== 'owner' && (
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button size="sm" variant="secondary" onPress={() => openEditRole(r)}>
                      <PencilSquareIcon className="h-4 w-4" />
                      ویرایش مجوزها
                    </Button>
                    {!r.is_system && (
                      <DeleteButton
                        size="sm"
                        label="حذف"
                        confirmLabel="تایید حذف؟"
                        onConfirm={() => deleteRoleMutation.mutate(r.id)}
                      />
                    )}
                  </div>
                )}
              </Card.Content>
            </Card>
          ))}
        </div>
      )}

      {/* Create User Modal */}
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
                نقش کاربری (شامل نقش‌های سفارشی)
              </label>
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
              >
                {rolesList.map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                شعبه فعالیت
              </label>
              <Select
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
              </Select>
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

      {/* Custom Role Builder & Grouped Permission Matrix Overlay */}
      <ResponsiveOverlay
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? `ویرایش نقش: ${editingRole.label}` : 'ساخت نقش دلخواه جدید (Custom RBAC)'}
        description="نام نقش را تعیین کرده و مجوزهای دقیق هر ماژول را فعال یا غیرفعال نمایید."
        size="xl"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">
              {toPersianDigits(selectedPermissions.length)} مجوز انتخاب شده
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" onPress={() => setRoleModalOpen(false)}>
                انصراف
              </Button>
              <Button
                variant="primary"
                isDisabled={saveRoleMutation.isPending || !roleDisplayName.trim()}
                onPress={() => saveRoleMutation.mutate()}
              >
                {saveRoleMutation.isPending ? 'در حال ذخیره...' : 'ذخیره نقش و مجوزها'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                عنوان فارسی نقش *
              </label>
              <input
                type="text"
                value={roleDisplayName}
                onChange={(e) => setRoleDisplayName(e.target.value)}
                placeholder="مثلاً سوپروایزر شیفت عصر"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            {!editingRole && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  شناسه انگلیسی (اختیاری)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={roleSlug}
                  onChange={(e) => setRoleSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  placeholder="evening_supervisor"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-left font-mono text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                توضیحات نقش
              </label>
              <input
                type="text"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
                placeholder="شرح مسئولیت‌ها و محدوده دسترسی این نقش..."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                سقف مجاز تخفیف فاکتور (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                dir="ltr"
                value={roleMaxDiscount}
                onChange={(e) => setRoleMaxDiscount(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Grouped Permission Matrix + Data-Scope Selector */}
          <div className="space-y-3 max-h-80 overflow-y-auto pl-1">
            {Object.entries(groupedPerms).map(([moduleKey, perms]) => {
              const allChecked = perms.length > 0 && perms.every((p) => selectedPermissions.includes(p))
              const catInfo = catalogData[moduleKey]
              return (
                <div
                  key={moduleKey}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      {catInfo?.title || MODULE_TITLES[moduleKey] || moduleKey}
                    </span>

                    <div className="flex items-center gap-2">
                      {catInfo?.supports_scope && (
                        <Select
                          aria-label={`محدوده دید داده ${moduleKey}`}
                          value={roleDataScopes[moduleKey] || 'branch'}
                          onChange={(e) =>
                            setRoleDataScopes((prev) => ({ ...prev, [moduleKey]: e.target.value }))
                          }
                          className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          <option value="all">دید داده: کل سازمان</option>
                          <option value="branch">دید داده: فقط شعبه</option>
                          <option value="assigned">دید داده: ارجاع‌شده به من</option>
                          <option value="own">دید داده: فقط ثبت خودم</option>
                        </Select>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleGroupPerms(perms)}
                        className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        {allChecked ? 'لغو همه' : 'انتخاب همه'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {perms.map((perm) => (
                      <div
                        key={perm}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-900 px-3 py-2 border border-slate-100 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                            {catInfo?.items?.[perm] || perm}
                          </div>
                          <div className="text-[9px] font-mono text-slate-400 truncate" dir="ltr">
                            {perm}
                          </div>
                        </div>
                        <Switch
                          size="sm"
                          isSelected={selectedPermissions.includes(perm)}
                          onChange={() => togglePerm(perm)}
                        >
                          <Switch.Content className="cursor-pointer">
                            <Switch.Control>
                              <Switch.Thumb />
                            </Switch.Control>
                          </Switch.Content>
                        </Switch>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </ResponsiveOverlay>
    </div>
  )
}
