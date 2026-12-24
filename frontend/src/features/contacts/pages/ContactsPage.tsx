import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, Card, Chip } from '@heroui/react'
import {
  MagnifyingGlassIcon,
  PlusIcon,
  PhoneIcon,
  EyeIcon,
  TrashIcon,
  UserIcon,
  BuildingOffice2Icon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { ResponsiveDataView, type DataColumn } from '../../../design-system/ResponsiveDataView'
import { ResponsiveOverlay } from '../../../design-system/ResponsiveOverlay'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { EmptyState } from '../../../components/ui/EmptyState'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { ResponsiveFilterBar } from '../../../components/ui/ResponsiveFilterBar'
import { DeleteButton } from '../../../components/devigner/DeleteButton'
import { notify } from '../../../lib/notify'
import { toPersianDigits } from '../../../lib/numerals'
import { formatToman } from '../../../lib/currency'
import { fa } from '../../../i18n/fa'
import type { Contact, Branch, PaginatedResponse } from '../../../types'
import { Select } from '../../../components/ui/Select'

const STATUS_MAP: Record<string, { label: string; color: 'success' | 'warning' | 'danger' | 'default' }> = {
  active: { label: 'فعال', color: 'success' },
  vip: { label: 'مشتری ویژه (VIP)', color: 'warning' },
  lead: { label: 'سرنخ جدید', color: 'default' },
  blocked: { label: 'مسدود', color: 'danger' },
}

export const ContactsPage: React.FC = () => {
  const [search, setSearch] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [page, setPage] = useState(1)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phonePrimary, setPhonePrimary] = useState('')
  const [nationalId, setNationalId] = useState('')
  const [email, setEmail] = useState('')
  const [contactBranchId, setContactBranchId] = useState('')
  const [status, setStatus] = useState('active')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const { data: contactsData, isLoading } = useQuery<PaginatedResponse<Contact>>({
    queryKey: ['contacts', search, selectedBranch, selectedStatus, page],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('page', String(page))
      if (search) params.append('search', search)
      if (selectedBranch) params.append('branch_id', selectedBranch)
      if (selectedStatus) params.append('status', selectedStatus)
      const res = await apiClient.get(`/contacts?${params.toString()}`)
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

  const createMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await apiClient.post('/contacts', payload)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] })
      queryClient.invalidateQueries({ queryKey: ['contacts-count'] })
      setIsModalOpen(false)
      resetForm()
    },
    onError: (err: any) => {
      setFormError(
        err.response?.data?.errors?.phone_primary?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/contacts/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] })
      queryClient.invalidateQueries({ queryKey: ['contacts-count'] })
    },
  })

  const resetForm = () => {
    setFirstName('')
    setLastName('')
    setPhonePrimary('')
    setNationalId('')
    setEmail('')
    setContactBranchId('')
    setStatus('active')
    setNotes('')
    setFormError(null)
  }

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    createMutation.mutate({
      first_name: firstName,
      last_name: lastName || null,
      phone_primary: phonePrimary,
      national_id: nationalId || null,
      email: email || null,
      branch_id: contactBranchId ? parseInt(contactBranchId, 10) : null,
      status,
      notes: notes || null,
    })
  }

  const contacts = contactsData?.data || []

  const columns: DataColumn<Contact>[] = [
    {
      key: 'name',
      label: 'نام مشتری',
      render: (c) => (
        <div className="flex items-center gap-3">
          <Avatar size="sm" color="accent">
            <Avatar.Fallback className="text-xs font-bold">
              {(c.first_name || 'م').slice(0, 1)}
            </Avatar.Fallback>
          </Avatar>
          <div>
            <div className="font-bold text-slate-900 dark:text-white">
              {c.first_name} {c.last_name || ''}
            </div>
            {c.national_id && (
              <div className="text-[11px] font-mono text-slate-400">
                کد ملی: {toPersianDigits(c.national_id)}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      label: 'شماره تماس',
      render: (c) => (
        <span className="font-mono font-bold text-slate-700 dark:text-slate-200" dir="ltr">
          {toPersianDigits(c.phone_primary)}
        </span>
      ),
    },
    {
      key: 'branch',
      label: 'شعبه',
      render: (c) => (
        <span className="text-slate-600 dark:text-slate-300">
          {c.branch?.name || 'مرکزی'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'وضعیت',
      render: (c) => {
        const meta = STATUS_MAP[c.status] ?? { label: c.status, color: 'default' as const }
        return (
          <Chip size="sm" variant="soft" color={meta.color}>
            {meta.label}
          </Chip>
        )
      },
    },
    {
      key: 'debt',
      label: 'مانده مالی',
      render: (c) => (
        <span className="font-bold text-slate-800 dark:text-slate-100">
          {formatToman(Number(c.total_debt || 0))}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'عملیات',
      align: 'end',
      render: (c) => (
        <div
          className="flex items-center justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label="مشاهده پرونده"
            onPress={() => navigate(`/contacts/${c.id}`)}
          >
            <EyeIcon className="h-4 w-4 text-blue-600" />
          </Button>
          <DeleteButton
            size="sm"
            label="حذف"
            confirmLabel="تایید؟"
            onConfirm={() => {
              deleteMutation.mutate(c.id)
              notify.success('مشتری حذف شد')
            }}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6" dir="rtl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {fa.contacts.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#8E939B] mt-1">
            {fa.contacts.subtitle}
          </p>
        </div>
        <Button
          variant="primary"
          className="rounded-full h-10 font-extrabold"
          onPress={() => {
            resetForm()
            setIsModalOpen(true)
          }}
        >
          <PlusIcon className="h-4 w-4" />
          {fa.contacts.addNew}
        </Button>
      </div>

      {/* Mobile Icon-Only Filter Sheet + Desktop Inline Filters */}
      <ResponsiveFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder="جستجو با نام، شماره موبایل یا کد ملی..."
        activeFilterCount={Number(Boolean(selectedBranch)) + Number(Boolean(selectedStatus))}
        onClearFilters={() => {
          setSelectedBranch('')
          setSelectedStatus('')
          setPage(1)
        }}
      >
        <Select
          value={selectedBranch}
          onChange={(e) => {
            setSelectedBranch(e.target.value)
            setPage(1)
          }}
          className="w-full sm:w-auto min-h-[42px] rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#232528] px-4 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#D9FF66]"
        >
          <option value="">همه شعب</option>
          {(branchesData?.branches ?? []).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>

        <Select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value)
            setPage(1)
          }}
          className="w-full sm:w-auto min-h-[42px] rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#232528] px-4 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#D9FF66]"
        >
          <option value="">همه وضعیت‌ها</option>
          <option value="active">فعال</option>
          <option value="vip">مشتری ویژه (VIP)</option>
          <option value="lead">سرنخ جدید</option>
          <option value="blocked">مسدود</option>
        </Select>
      </ResponsiveFilterBar>

      {/* Responsive Table (Desktop) / Card List (Mobile) — ZERO DOM nesting bugs */}
      <Card className="rounded-[26px] border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1E2022]">
        <Card.Content className="p-0 sm:p-2">
          <ResponsiveDataView
            ariaLabel="لیست مشتریان و مخاطبین"
            items={contacts}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(c) => navigate(`/contacts/${c.id}`)}
            emptyState={
              <EmptyState
                icon={<UserIcon className="h-8 w-8 text-slate-400" />}
                title="هنوز مشتری‌ای ثبت نشده است"
                description="برای شروع، اولین مشتری خود را با شماره موبایل و کد ملی معتبر ثبت کنید."
              />
            }
            renderMobileCard={(c) => {
              const meta = STATUS_MAP[c.status] ?? { label: c.status, color: 'default' as const }
              return (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Avatar size="sm" color="accent">
                        <Avatar.Fallback className="text-xs font-bold">
                          {(c.first_name || 'م').slice(0, 1)}
                        </Avatar.Fallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {c.first_name} {c.last_name || ''}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500 mt-0.5">
                          <PhoneIcon className="h-3.5 w-3.5 text-blue-500" />
                          <span dir="ltr">{toPersianDigits(c.phone_primary)}</span>
                        </div>
                      </div>
                    </div>
                    <Chip size="sm" variant="soft" color={meta.color}>
                      {meta.label}
                    </Chip>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1 text-slate-500">
                      <BuildingOffice2Icon className="h-3.5 w-3.5" />
                      {c.branch?.name || 'شعبه مرکزی'}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatToman(Number(c.total_debt || 0))}
                    </span>
                  </div>
                </div>
              )
            }}
          />

          <PaginationBar
            currentPage={contactsData?.current_page ?? page}
            lastPage={contactsData?.last_page ?? 1}
            total={contactsData?.total}
            onPageChange={setPage}
          />
        </Card.Content>
      </Card>

      {/* Responsive Modal (Desktop) / Bottom-Sheet Drawer (Mobile) with VibeFarsi Inputs */}
      <ResponsiveOverlay
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="ثبت مشتری / مخاطب جدید"
        description="اطلاعات هویتی با اعتبارسنجی استاندارد ایران (موبایل و کد ملی) بررسی می‌شود."
        size="lg"
      >
        <form onSubmit={handleCreateContact} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام *
              </label>
              <input
                required
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="مثلاً علی"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام خانوادگی
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="مثلاً رضایی"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <IranianIdentityInput
              kind="mobile"
              label="شماره موبایل *"
              value={phonePrimary}
              onChange={setPhonePrimary}
            />

            <IranianIdentityInput
              kind="national_id"
              label="کد ملی (اختیاری)"
              value={nationalId}
              onChange={setNationalId}
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                شعبه مرتبط
              </label>
              <Select
                value={contactBranchId}
                onChange={(e) => setContactBranchId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
              >
                <option value="">شعبه مرکزی</option>
                {(branchesData?.branches ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                وضعیت مشتری
              </label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
              >
                <option value="active">فعال</option>
                <option value="vip">مشتری ویژه (VIP)</option>
                <option value="lead">سرنخ جدید</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              یادداشت اولیه
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="توضیحات تکمیلی درباره مشتری..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onPress={() => setIsModalOpen(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              variant="primary"
              isDisabled={createMutation.isPending || !firstName || !phonePrimary}
            >
              {createMutation.isPending ? 'در حال ثبت...' : 'ذخیره مشتری'}
            </Button>
          </div>
        </form>
      </ResponsiveOverlay>
    </div>
  )
}
