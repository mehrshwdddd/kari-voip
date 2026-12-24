import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  GripVertical,
  Info,
  Plus,
  Receipt,
  RefreshCw,
  User,
  UserPlus,
  XCircle,
} from 'lucide-react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Badge } from '../../../components/ui/Badge'
import { Modal } from '../../../components/ui/Modal'
import { EmptyState } from '../../../components/ui/EmptyState'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'
import { Dropdown } from '../../../components/ui/Dropdown'
import { Combobox } from '../../../components/ui/Combobox'
import { ActionButton } from '../../../components/ui/ActionButton'
import { KpiCard } from '../../../components/ui/KpiCard'
import { StatusIcon, appointmentStatusMeta } from '../../../components/ui/StatusIcon'
import { DetailHero } from '../../../components/ui/DetailHero'
import { Fact } from '../../../components/ui/Fact'
import { Stepper } from '../../../components/ui/Stepper'
import { FilterBar } from '../../../components/ui/FilterBar'
import { Skeleton } from '../../../components/ui/Skeleton'
import { LeaveConfirm } from '../../../components/ui/LeaveConfirm'
import { InvoiceReceiptPrinter } from '../../../components/billing/InvoiceReceiptPrinter'
import { InvoicePdfPreviewModal } from '../../../components/billing/InvoicePdfPreviewModal'
import { JalaliDatePicker } from '../../../components/vibefarsi/JalaliDatePicker'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { ModuleSettingsDrawer } from '../../../components/settings/ModuleSettingsDrawer'
import {
  BookingSlotAndWaitlistStudio,
  type WaitlistEntry,
} from '../../../components/appointments/BookingSlotAndWaitlistStudio'
import { HoldCountdown } from '../../../components/appointments/HoldCountdown'
import { notify } from '../../../lib/notify'
import { toPersianDigits } from '../../../lib/numerals'
import { formatToman } from '../../../lib/currency'
import { formatJalali } from '../../../lib/jalali'
import { subscribeToBranchAppointments } from '../../../lib/realtime'
import { fa } from '../../../i18n/fa'
import { cn } from '../../../lib/utils'
import type {
  Appointment,
  Contact,
  PaginatedResponse,
  ServiceItem,
  ServiceFormField,
  StaffMember,
  TimeSlot,
} from '../../../types'
import { Select } from '../../../components/ui/Select'

interface SlotsResponse {
  is_closed: boolean
  reason: string | null
  rule_source?: string
  work_start?: string | null
  work_end?: string | null
  breaks?: Array<{ start: string; end: string; label?: string | null; source?: string }>
  duration_minutes?: number
  buffer_before_minutes?: number
  buffer_after_minutes?: number
  capacity_per_slot?: number
  capacity_per_day?: number | null
  remaining_day_capacity?: number | null
  slots: TimeSlot[]
}

interface BookingPrefill {
  serviceId?: string
  staffId?: string
  date?: string
  startTime?: string
  contactId?: string
  waitlist?: WaitlistEntry
}

function localIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function todayIso(): string {
  return localIso(new Date())
}

function dateFromIso(iso: string): Date {
  const parsed = new Date(`${iso}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

function addDaysIso(iso: string, days: number): string {
  const date = dateFromIso(iso)
  date.setDate(date.getDate() + days)
  return localIso(date)
}

function startOfIranianWeek(iso: string): string {
  const date = dateFromIso(iso)
  const offset = (date.getDay() + 1) % 7 // Saturday is the first day of the week in Iran
  date.setDate(date.getDate() - offset)
  return localIso(date)
}

const WEEKDAY_LABELS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه']

function aptDateKey(value?: string | null): string {
  return (value || '').slice(0, 10)
}

function aptTimeLabel(value?: string | null): string {
  return (value || '').slice(11, 16)
}

function contactName(contact?: Contact | null): string {
  if (!contact) return ''
  return contact.full_name || `${contact.first_name || ''} ${contact.last_name || ''}`.trim()
}

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'pending', label: 'در انتظار تایید' },
  { value: 'confirmed', label: 'تأیید شده' },
  { value: 'completed', label: 'تکمیل شده' },
  { value: 'no_show', label: 'عدم حضور' },
  { value: 'cancelled', label: 'لغو شده' },
]

const STATUS_LABELS: Record<string, string> = Object.fromEntries(
  STATUS_FILTER_OPTIONS.filter((item) => item.value).map((item) => [item.value, item.label])
)

function getBranchId(): number | string | null {
  try {
    const raw = sessionStorage.getItem('voicereach_auth')
    if (!raw) return null
    const parsed = JSON.parse(raw) as { user?: { branch?: { id?: number | string } } }
    return parsed.user?.branch?.id ?? null
  } catch {
    return null
  }
}

export const AppointmentsPage: React.FC = () => {
  const queryClient = useQueryClient()

  const [selectedDate, setSelectedDate] = useState(todayIso())
  const [filterByDate, setFilterByDate] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [serviceFilter, setServiceFilter] = useState('')
  const [staffFilter, setStaffFilter] = useState('')
  const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'kanban' | 'slots_waitlist'>('list')
  const [page, setPage] = useState(1)
  const [showEmptySlots, setShowEmptySlots] = useState(true)
  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [serviceModalOpen, setServiceModalOpen] = useState(false)
  const [staffModalOpen, setStaffModalOpen] = useState(false)
  const [receiptInvoiceId] = useState<number | null>(null)
  const [pdfPreviewId, setPdfPreviewId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [detailAppointment, setDetailAppointment] = useState<Appointment | null>(null)
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const draggedIdRef = useRef<number | null>(null)

  // Booking modal state
  const [bookStep, setBookStep] = useState<1 | 2>(1)
  const [bookServiceId, setBookServiceId] = useState('')
  const [bookStaffId, setBookStaffId] = useState('')
  const [bookingDate, setBookingDate] = useState(todayIso())
  const [contactId, setContactId] = useState('')
  const [selectedSlotTime, setSelectedSlotTime] = useState('')
  const [selectedSlotStartsAt, setSelectedSlotStartsAt] = useState('')
  const [notes, setNotes] = useState('')
  const [formResponses, setFormResponses] = useState<Record<string, string>>({})
  const [pendingWaitlist, setPendingWaitlist] = useState<WaitlistEntry | null>(null)
  const [heldInfo, setHeldInfo] = useState<{ starts_at: string; expires_at: string } | null>(null)

  // New Service form state
  const [srvName, setSrvName] = useState('')
  const [srvDuration, setSrvDuration] = useState('30')
  const [srvBuffer, setSrvBuffer] = useState('10')
  const [srvBufferBefore, setSrvBufferBefore] = useState('0')
  const [srvBufferAfter, setSrvBufferAfter] = useState('10')
  const [srvCapSlot, setSrvCapSlot] = useState('1')
  const [srvCapDay, setSrvCapDay] = useState('')
  const [srvPrice, setSrvPrice] = useState('500000')
  const [srvFields, setSrvFields] = useState<Array<{ label: string; type: string; required: boolean }>>([])

  // New Staff form state
  const [stfName, setStfName] = useState('')
  const [stfTitle, setStfTitle] = useState('متخصص و مشاور')
  const [stfPhone, setStfPhone] = useState('')

  const { data: appointmentsData, isLoading } = useQuery<PaginatedResponse<Appointment>>({
    queryKey: ['appointments-list', statusFilter, filterByDate ? selectedDate : 'all', page, serviceFilter, staffFilter],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('page', String(page))
      if (statusFilter) params.append('status', statusFilter)
      if (filterByDate && selectedDate) params.append('date', selectedDate)
      if (serviceFilter) params.append('service_id', serviceFilter)
      if (staffFilter) params.append('staff_id', staffFilter)
      const res = await apiClient.get(`/appointments?${params.toString()}`)
      return res.data
    },
    refetchInterval: 15000,
  })

  const { data: servicesData } = useQuery<{ services: ServiceItem[] }>({
    queryKey: ['services-list'],
    queryFn: async () => {
      const res = await apiClient.get('/services')
      return res.data
    },
  })

  const { data: staffData } = useQuery<{ staff: StaffMember[] }>({
    queryKey: ['staff-list'],
    queryFn: async () => {
      const res = await apiClient.get('/staff')
      return res.data
    },
  })

  const { data: contactsData } = useQuery<PaginatedResponse<Contact>>({
    queryKey: ['contacts-select'],
    queryFn: async () => {
      const res = await apiClient.get('/contacts?per_page=100')
      return res.data
    },
  })

  const { data: waitlistsData } = useQuery<{ data: WaitlistEntry[] }>({
    queryKey: ['booking-v4-waitlists'],
    queryFn: async () => {
      const res = await apiClient.get('/booking-v4/waitlists')
      return res.data
    },
    refetchInterval: 25000,
  })

  const services = servicesData?.services ?? []
  const staffList = staffData?.staff ?? []
  const contacts = contactsData?.data ?? []
  const waitlists = waitlistsData?.data ?? []
  const appointments = appointmentsData?.data ?? []

  const filterServiceId = serviceFilter || String(services[0]?.id || '')
  const filterStaffId = staffFilter || String(staffList[0]?.id || '')

  // Filtered day slots (KPI + transparent policy panel)
  const { data: daySlotsData, isFetching: daySlotsFetching } = useQuery<SlotsResponse>({
    queryKey: ['booking-v4-slots', filterServiceId, filterStaffId, selectedDate],
    queryFn: async () => {
      const res = await apiClient.get(
        `/booking-v4/slots?service_id=${filterServiceId}&staff_id=${filterStaffId}&date=${selectedDate}`
      )
      return res.data
    },
    enabled: Boolean(filterServiceId && filterStaffId),
    refetchInterval: 30000,
  })

  // Live calendar appointments (whole calendar grid, independent from pagination)
  const { data: calendarAppointmentsData } = useQuery<PaginatedResponse<Appointment>>({
    queryKey: ['appointments-calendar', statusFilter, serviceFilter, staffFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ per_page: '100' })
      if (statusFilter) params.append('status', statusFilter)
      if (serviceFilter) params.append('service_id', serviceFilter)
      if (staffFilter) params.append('staff_id', staffFilter)
      const res = await apiClient.get(`/appointments?${params.toString()}`)
      return res.data
    },
    enabled: viewMode === 'calendar',
    refetchInterval: 20000,
  })
  const calendarAppointments = viewMode === 'calendar' ? calendarAppointmentsData?.data ?? [] : appointments

  const weekDays = useMemo(() => {
    const start = startOfIranianWeek(selectedDate)
    return Array.from({ length: 7 }, (_, index) => addDaysIso(start, index))
  }, [selectedDate])

  const weekQueries = useQueries({
    queries: weekDays.map((day) => ({
      queryKey: ['booking-week-slots', filterServiceId, filterStaffId, day],
      queryFn: async (): Promise<SlotsResponse> => {
        try {
          const res = await apiClient.get(
            `/booking-v4/slots?service_id=${filterServiceId}&staff_id=${filterStaffId}&date=${day}`
          )
          return res.data
        } catch {
          return { is_closed: false, reason: null, slots: [] }
        }
      },
      enabled: viewMode === 'calendar' && Boolean(filterServiceId && filterStaffId),
      refetchInterval: 20000,
      retry: false,
    })),
  })

  // Booking modal derived values
  const modalServiceId = bookServiceId || serviceFilter || String(services[0]?.id || '')
  const modalStaffId = bookStaffId || staffFilter || String(staffList[0]?.id || '')
  const modalService = services.find((item) => String(item.id) === modalServiceId)
  const modalStaff = staffList.find((item) => String(item.id) === modalStaffId)

  const { data: modalSlotsData, isFetching: modalSlotsLoading } = useQuery<SlotsResponse>({
    queryKey: ['booking-v4-slots', modalServiceId, modalStaffId, bookingDate],
    queryFn: async () => {
      const res = await apiClient.get(
        `/booking-v4/slots?service_id=${modalServiceId}&staff_id=${modalStaffId}&date=${bookingDate}`
      )
      return res.data
    },
    enabled: bookModalOpen && Boolean(modalServiceId && modalStaffId && bookingDate),
  })
  const modalSlots = modalSlotsData?.slots ?? []

  // Reverb live channel (no-op when VITE_REVERB_APP_KEY is not set)
  const branchId = useMemo(() => getBranchId(), [])
  useEffect(() => {
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ['appointments-list'] })
      queryClient.invalidateQueries({ queryKey: ['appointments-calendar'] })
      queryClient.invalidateQueries({ queryKey: ['booking-v4-slots'] })
      queryClient.invalidateQueries({ queryKey: ['booking-week-slots'] })
      queryClient.invalidateQueries({ queryKey: ['booking-v4-waitlists'] })
    }
    return subscribeToBranchAppointments(branchId, invalidate)
  }, [branchId, queryClient])

  const invalidateAppointments = () => {
    queryClient.invalidateQueries({ queryKey: ['appointments-list'] })
    queryClient.invalidateQueries({ queryKey: ['appointments-calendar'] })
    queryClient.invalidateQueries({ queryKey: ['booking-v4-slots'] })
    queryClient.invalidateQueries({ queryKey: ['booking-week-slots'] })
    queryClient.invalidateQueries({ queryKey: ['booking-v4-waitlists'] })
  }

  const holdMutation = useMutation({
    mutationFn: async (slot: TimeSlot) => {
      const res = await apiClient.post('/booking-v4/holds', {
        service_id: Number(modalServiceId),
        staff_id: Number(modalStaffId),
        starts_at: slot.starts_at,
        contact_id: contactId ? Number(contactId) : undefined,
        ttl_minutes: 5,
      })
      return res.data
    },
    onSuccess: (res, slot) => {
      const hold = res?.data ?? res
      setHeldInfo({
        starts_at: slot.starts_at,
        expires_at: hold?.expires_at ?? new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      })
      queryClient.invalidateQueries({ queryKey: ['booking-v4-slots'] })
    },
    onError: () => {
      // A failed hold should not block the operator; the final booking re-checks capacity.
      setHeldInfo(null)
    },
  })

  const bookMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await apiClient.post('/appointments', payload)
      if (pendingWaitlist) {
        try {
          await apiClient.put(`/booking-v4/waitlists/${pendingWaitlist.id}`, { status: 'booked' })
        } catch {
          // The appointment exists; waitlist status sync is best-effort.
        }
      }
      return res.data
    },
    onSuccess: (res) => {
      invalidateAppointments()
      setBookModalOpen(false)
      setPendingWaitlist(null)
      setBookStep(1)
      setSelectedSlotTime('')
      setSelectedSlotStartsAt('')
      setHeldInfo(null)
      setNotes('')
      setFormResponses({})
      setContactId('')
      setFormError(null)
      const message = res.message || 'نوبت با موفقیت ثبت شد.'
      setFeedback(message)
      notify.success(message)
      window.setTimeout(() => setFeedback(null), 4000)
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fa.common.error
      setFormError(message)
      notify.error(message)
    },
  })

  const statusMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'confirm' | 'complete' | 'no-show' }) => {
      const res = await apiClient.post(`/appointments/${id}/${action}`)
      return res.data
    },
    onSuccess: (res) => {
      invalidateAppointments()
      setFeedback(res.message)
      notify.success(res.message)
      window.setTimeout(() => setFeedback(null), 3500)
    },
    onError: () => notify.error(fa.common.error),
  })

  const cancelMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.patch(`/appointments/${id}`, { status: 'cancelled' })
      return res.data
    },
    onSuccess: (res) => {
      invalidateAppointments()
      setFeedback(res.message || 'نوبت لغو شد و لیست انتظار اطلاع‌رسانی گردید.')
      notify.success(res.message || 'نوبت لغو شد و لیست انتظار اطلاع‌رسانی گردید.')
    },
  })

  const rescheduleMutation = useMutation({
    mutationFn: async ({ id, starts_at }: { id: number; starts_at: string }) => {
      const res = await apiClient.patch(`/appointments/${id}`, { starts_at })
      return res.data
    },
    onSuccess: (res) => {
      invalidateAppointments()
      setDraggingId(null)
      const message = res?.message || 'نوبت با موفقیت جابجا شد.'
      setFeedback(message)
      notify.success(message)
      window.setTimeout(() => setFeedback(null), 3500)
    },
    onError: (err: unknown) => {
      setDraggingId(null)
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'جابجایی نوبت ممکن نیست.'
      setFormError(message)
      notify.error(message)
    },
  })

  const issueInvoiceMutation = useMutation({
    mutationFn: async (apt: Appointment) => {
      const resolvedContactId = apt.contact_id || apt.contact?.id
      const resolvedServiceId = apt.service_id || apt.service?.id
      const resolvedPrice =
        Number(apt.price) || Number(apt.service?.price) || Number(apt.total_amount) || 500000

      const res = await apiClient.post('/invoices', {
        contact_id: resolvedContactId,
        appointment_id: apt.id,
        type: 'service',
        items: [
          {
            name: apt.service?.name || 'خدمت نوبت‌دهی',
            description: `نوبت شماره ${apt.booking_number}`,
            quantity: 1,
            unit_price: resolvedPrice,
            discount_amount: Number(apt.discount) || 0,
            tax_percent: 9,
            service_id: resolvedServiceId || null,
          },
        ],
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['invoices-list'] })
      const invId = res.invoice?.id ?? res.data?.id
      if (invId) setPdfPreviewId(invId)
      notify.success(res.message || 'فاکتور نوبت با موفقیت صادر شد')
      setFeedback(res.message || 'فاکتور نوبت با موفقیت صادر شد.')
      window.setTimeout(() => setFeedback(null), 4000)
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'خطا در صدور فاکتور نوبت.'
      notify.error(msg)
      setFormError(msg)
    },
  })

  const createServiceMutation = useMutation({
    mutationFn: async () => {
      const schema: ServiceFormField[] = srvFields
        .filter((field) => field.label.trim() !== '')
        .map((field) => ({
          label: field.label.trim(),
          type: (field.type as ServiceFormField['type']) || 'text',
          required: field.required,
        }))
      const res = await apiClient.post('/services', {
        name: srvName,
        duration_minutes: parseInt(srvDuration, 10) || 30,
        buffer_minutes: parseInt(srvBuffer, 10) || 0,
        buffer_before_minutes: parseInt(srvBufferBefore, 10) || 0,
        buffer_after_minutes: parseInt(srvBufferAfter, 10) || 0,
        capacity_per_slot: parseInt(srvCapSlot, 10) || 1,
        capacity_per_day: srvCapDay ? parseInt(srvCapDay, 10) : null,
        price: parseFloat(srvPrice) || 0,
        booking_form_schema: schema.length > 0 ? schema : null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services-list'] })
      setServiceModalOpen(false)
      setSrvName('')
      setSrvFields([])
      notify.success('خدمت جدید تعریف شد.')
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'ثبت خدمت انجام نشد.'
      notify.error(msg)
    },
  })

  const createStaffMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/staff', {
        name: stfName,
        title: stfTitle,
        phone: stfPhone || null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-list'] })
      setStaffModalOpen(false)
      setStfName('')
      notify.success('کارشناس جدید ثبت شد.')
    },
    onError: () => notify.error('ثبت کارشناس انجام نشد.'),
  })

  const openBookModal = useCallback(
    (prefill: BookingPrefill = {}) => {
      setFormError(null)
      setBookStep(1)
      setBookServiceId(prefill.serviceId ?? (serviceFilter || String(services[0]?.id || '')))
      setBookStaffId(prefill.staffId ?? (staffFilter || String(staffList[0]?.id || '')))
      setBookingDate(prefill.date ?? selectedDate ?? todayIso())
      setContactId(prefill.contactId ?? '')
      setSelectedSlotTime(prefill.startTime ?? '')
      setSelectedSlotStartsAt(prefill.startTime && prefill.date ? `${prefill.date}T${prefill.startTime}:00` : '')
      setHeldInfo(null)
      setNotes('')
      setFormResponses({})
      setPendingWaitlist(prefill.waitlist ?? null)
      setBookModalOpen(true)
    },
    [selectedDate, serviceFilter, services, staffFilter, staffList]
  )

  const selectModalSlot = (slot: TimeSlot) => {
    if (!slot.available) return
    setSelectedSlotTime(slot.time_label || slot.start_time)
    setSelectedSlotStartsAt(slot.starts_at || `${bookingDate}T${slot.start_time}:00`)
    setHeldInfo(null)
    holdMutation.mutate(slot)
  }

  const goToStepTwo = () => {
    if (!selectedSlotTime || !modalServiceId || !modalStaffId) {
      setFormError('لطفاً خدمت، کارشناس و یک اسلات آزاد انتخاب کنید.')
      return
    }
    setFormError(null)
    setBookStep(2)
  }

  const handleBookSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(null)
    const targetContactId = contactId || String(contacts[0]?.id || '')
    if (!targetContactId) {
      setFormError('لطفاً مراجع را انتخاب کنید.')
      return
    }
    const schema = modalService?.booking_form_schema ?? []
    const missing = schema.find((field) => field.required && !String(formResponses[field.label] ?? '').trim())
    if (missing) {
      setFormError(`تکمیل فیلد «${missing.label}» الزامی است.`)
      return
    }
    bookMutation.mutate({
      contact_id: parseInt(targetContactId, 10),
      service_id: parseInt(modalServiceId, 10),
      staff_id: parseInt(modalStaffId, 10),
      starts_at: `${bookingDate} ${selectedSlotTime}:00`,
      notes: notes || null,
      source: 'manual',
      form_responses: Object.keys(formResponses).length > 0 ? formResponses : null,
    })
  }

  const handleDropOnSlot = (event: React.DragEvent, day: string, slot: TimeSlot) => {
    event.preventDefault()
    if (!slot.available) return
    const raw = event.dataTransfer.getData('text/plain') || String(draggedIdRef.current ?? '')
    const id = Number(raw)
    draggedIdRef.current = null
    if (!Number.isFinite(id) || id <= 0) return
    const appointment = calendarAppointments.find((item) => item.id === id)
    if (
      appointment &&
      aptDateKey(appointment.starts_at) === day &&
      aptTimeLabel(appointment.starts_at) === (slot.time_label || slot.start_time)
    ) {
      setDraggingId(null)
      return
    }
    rescheduleMutation.mutate({ id, starts_at: `${day} ${slot.start_time}:00` })
  }

  const appointmentsByDay = useMemo(() => {
    const map: Record<string, Appointment[]> = {}
    for (const appointment of calendarAppointments) {
      const key = aptDateKey(appointment.starts_at)
      if (!map[key]) map[key] = []
      map[key].push(appointment)
    }
    return map
  }, [calendarAppointments])

  const activeChips = [
    ...(statusFilter
      ? [
          {
            key: 'status',
            label: `وضعیت: ${STATUS_LABELS[statusFilter] || statusFilter}`,
            onRemove: () => {
              setStatusFilter('')
              setPage(1)
            },
          },
        ]
      : []),
    ...(serviceFilter
      ? [
          {
            key: 'service',
            label: `خدمت: ${services.find((item) => String(item.id) === serviceFilter)?.name || serviceFilter}`,
            onRemove: () => {
              setServiceFilter('')
              setPage(1)
            },
          },
        ]
      : []),
    ...(staffFilter
      ? [
          {
            key: 'staff',
            label: `کارشناس: ${staffList.find((item) => String(item.id) === staffFilter)?.name || staffFilter}`,
            onRemove: () => {
              setStaffFilter('')
              setPage(1)
            },
          },
        ]
      : []),
    ...(filterByDate
      ? [
          {
            key: 'date',
            label: `تاریخ: ${toPersianDigits(selectedDate)}`,
            onRemove: () => setFilterByDate(false),
          },
        ]
      : []),
  ]

  const clearAllFilters = () => {
    setStatusFilter('')
    setServiceFilter('')
    setStaffFilter('')
    setFilterByDate(false)
    setPage(1)
  }

  const confirmedCount = appointments.filter((item) => item.status === 'confirmed').length
  const completedCount = appointments.filter((item) => item.status === 'completed').length
  const totalCount = appointmentsData?.total ?? appointments.length
  const availableSlotsToday = (daySlotsData?.slots ?? []).filter((slot) => slot.available).length

  const statusOptions = STATUS_FILTER_OPTIONS
  const serviceFilterOptions = [
    { value: '', label: 'همه خدمات' },
    ...services.map((service) => ({ value: String(service.id), label: service.name })),
  ]
  const staffFilterOptions = [
    { value: '', label: 'همه کارشناسان' },
    ...staffList.map((member) => ({ value: String(member.id), label: member.name })),
  ]

  const slotLabel = (slot: TimeSlot) => slot.time_label || slot.start_time

  return (
    <div className="space-y-6">
      <LeaveConfirm dirty={bookModalOpen && bookStep === 2} />

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">{fa.appointments.title}</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{fa.appointments.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<Plus className="h-4 w-4 text-blue-600" />}
            onClick={() => setServiceModalOpen(true)}
          >
            {fa.appointments.addService}
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<UserPlus className="h-4 w-4 text-amber-600" />}
            onClick={() => setStaffModalOpen(true)}
          >
            {fa.appointments.addStaff}
          </Button>
          <Button
            size="md"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => openBookModal()}
          >
            {fa.appointments.bookNew}
          </Button>
          <ModuleSettingsDrawer module="appointments" buttonLabel="تنظیمات نوبت‌دهی" />
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          {feedback}
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard
          label="کل نوبت‌ها"
          value={toPersianDigits(totalCount)}
          tone="indigo"
          icon={<Calendar className="h-5 w-5" />}
          testId="kpi-total"
        />
        <KpiCard
          label="نوبت‌های قطعی"
          value={toPersianDigits(confirmedCount)}
          tone="emerald"
          icon={<CheckCircle2 className="h-5 w-5" />}
          testId="kpi-confirmed"
        />
        <KpiCard
          label="تکمیل‌شده"
          value={toPersianDigits(completedCount)}
          tone="blue"
          icon={<CheckCircle2 className="h-5 w-5" />}
          testId="kpi-completed"
        />
        <KpiCard
          label="ظرفیت آزاد امروز"
          value={toPersianDigits(availableSlotsToday)}
          unit="اسلات"
          tone="amber"
          subtitle={daySlotsData?.is_closed ? 'روز تعطیل است' : undefined}
          icon={<Clock className="h-5 w-5" />}
          testId="kpi-capacity"
        />
        <KpiCard
          label="لیست انتظار"
          value={toPersianDigits(waitlists.length)}
          tone="purple"
          icon={<User className="h-5 w-5" />}
          testId="kpi-waitlist"
        />
      </div>

      {/* Filter bar */}
      <FilterBar activeChips={activeChips} onClearAll={activeChips.length > 0 ? clearAllFilters : undefined} resultCount={totalCount}>
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">فیلتر وضعیت</span>
          <Dropdown
            ariaLabel="فیلتر وضعیت"
            options={statusOptions}
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value)
              setPage(1)
            }}
            testId="status-filter"
          />
        </div>
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">جستجوی خدمت</span>
          <Combobox
            ariaLabel="فیلتر خدمت"
            options={services.map((service) => ({
              value: String(service.id),
              label: service.name,
              description: `${toPersianDigits(service.duration_minutes || 30)} دقیقه`,
            }))}
            value={serviceFilter}
            onChange={(value) => {
              setServiceFilter(value)
              setPage(1)
            }}
            placeholder="همه خدمات"
            testId="service-filter"
          />
        </div>
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">فیلتر کارشناس</span>
          <Dropdown
            ariaLabel="فیلتر کارشناس"
            options={staffFilterOptions}
            value={staffFilter}
            onChange={(value) => {
              setStaffFilter(value)
              setPage(1)
            }}
            testId="staff-filter"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">تاریخ شمسی</span>
            {filterByDate && (
              <button
                type="button"
                onClick={() => setFilterByDate(false)}
                className="text-[10px] font-bold text-rose-600 hover:underline"
              >
                نمایش همه تاریخ‌ها
              </button>
            )}
          </div>
          <JalaliDatePicker
            value={selectedDate}
            onChange={(iso) => {
              setSelectedDate(iso)
              setFilterByDate(true)
              setPage(1)
            }}
          />
        </div>
      </FilterBar>

      {/* View switcher + live/policy info */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <LiquidTabBar
          layoutId="appointments-view-mode"
          activeId={viewMode}
          onChange={(id) => setViewMode(id as 'list' | 'calendar' | 'kanban' | 'slots_waitlist')}
          items={[
            { id: 'list', label: 'نمای فهرستی و جزئیات', badge: appointments.length },
            { id: 'calendar', label: 'تقویم هفتگی و درگ‌ودراپ' },
            { id: 'kanban', label: 'نمای کانبان وضعیت پذیرش' },
            { id: 'slots_waitlist', label: 'اسلات‌پیکر ۴ لایه و لیست انتظار' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 dark:border-white/[0.08] dark:bg-[#1E2022]">
            <RefreshCw className={cn('h-3 w-3', daySlotsFetching && 'animate-spin')} />
            به‌روزرسانی زنده (Reverb + همگام‌سازی دوره‌ای)
          </span>
          {daySlotsData && (
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 dark:border-white/[0.08] dark:bg-[#1E2022]">
              {daySlotsData.is_closed
                ? daySlotsData.reason || 'روز تعطیل'
                : `ظرفیت هر اسلات: ${toPersianDigits(daySlotsData.capacity_per_slot ?? 1)} • بافر ${toPersianDigits(
                    daySlotsData.buffer_before_minutes ?? 0
                  )}/${toPersianDigits(daySlotsData.buffer_after_minutes ?? 0)} دقیقه`}
            </span>
          )}
        </div>
      </div>

      {/* View content */}
      {viewMode === 'slots_waitlist' ? (
        <BookingSlotAndWaitlistStudio
          services={services}
          staffList={staffList}
          contacts={contacts}
          onConvertWaitlist={(entry) =>
            openBookModal({
              serviceId: entry.service?.id ? String(entry.service.id) : undefined,
              staffId: entry.staff?.id ? String(entry.staff.id) : undefined,
              date: entry.preferred_date ? String(entry.preferred_date).slice(0, 10) : undefined,
              contactId: entry.contact?.id ? String(entry.contact.id) : undefined,
              waitlist: entry,
            })
          }
        />
      ) : viewMode === 'calendar' ? (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(addDaysIso(selectedDate, -7))}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-300"
              >
                هفته قبل
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso())}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-300"
              >
                امروز
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(addDaysIso(selectedDate, 7))}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-300"
              >
                هفته بعد
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={showEmptySlots}
                onClick={() => setShowEmptySlots((current) => !current)}
                className={cn(
                  'inline-flex min-h-[34px] items-center gap-2 rounded-full border px-3 text-[11px] font-bold transition-colors',
                  showEmptySlots
                    ? 'border-[#8C7BFF]/40 bg-[#8C7BFF]/10 text-[#6D5CE7] dark:text-[#C4BAFF]'
                    : 'border-slate-200 bg-white text-slate-500 dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-400'
                )}
              >
                <span
                  className={cn(
                    'relative h-4 w-7 rounded-full transition-colors',
                    showEmptySlots ? 'bg-[#8C7BFF]' : 'bg-slate-300 dark:bg-[#303338]'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all',
                      showEmptySlots ? 'start-3.5' : 'start-0.5'
                    )}
                  />
                </span>
                نمایش اسلات‌های خالی
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              اسلات آزاد
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              قفل موقت
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              تکمیل
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#8C7BFF]" />
              نوبت ثبت‌شده
            </span>
            <span className="inline-flex items-center gap-1">
              <GripVertical className="h-3.5 w-3.5" />
              برای جابجایی، کارت نوبت را روی اسلات آزاد بکشید
            </span>
          </div>

          {rescheduleMutation.isPending && (
            <div className="rounded-2xl bg-[#8C7BFF]/10 px-3 py-2 text-[11px] font-bold text-[#6D5CE7] dark:text-[#C4BAFF]">
              در حال جابجایی نوبت...
            </div>
          )}

          <div className="grid auto-cols-[minmax(190px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
            {weekDays.map((day, dayIndex) => {
              const slotsData = weekQueries[dayIndex]?.data as SlotsResponse | undefined
              const isFetching = Boolean(weekQueries[dayIndex]?.isFetching)
              const dayAppointments = appointmentsByDay[day] ?? []
              const weekdayLabel = WEEKDAY_LABELS[dateFromIso(day).getDay()]
              const isToday = day === todayIso()

              return (
                <div
                  key={day}
                  data-testid={`calendar-day-${day}`}
                  className={cn(
                    'flex min-w-0 flex-col gap-2 rounded-2xl border bg-slate-50/70 p-2.5 dark:bg-[#26282B]/50',
                    isToday
                      ? 'border-[#8C7BFF]/50 ring-2 ring-[#8C7BFF]/15'
                      : 'border-slate-200/80 dark:border-white/[0.06]'
                  )}
                >
                  <div className="flex items-center justify-between gap-1 border-b border-slate-200/70 pb-2 dark:border-white/[0.06]">
                    <div>
                      <div className="text-[11px] font-black text-slate-800 dark:text-slate-100">{weekdayLabel}</div>
                      <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {formatJalali(`${day}T12:00:00`, false)}
                      </div>
                    </div>
                    {isToday && (
                      <span className="rounded-full bg-[#8C7BFF]/15 px-2 py-0.5 text-[9px] font-black text-[#6D5CE7] dark:text-[#C4BAFF]">
                        امروز
                      </span>
                    )}
                  </div>

                  {dayAppointments.length > 0 && (
                    <div className="space-y-2">
                      {dayAppointments.map((appointment) => {
                        const meta = appointmentStatusMeta(appointment.status)
                        return (
                          <div
                            key={appointment.id}
                            draggable
                            data-testid={`calendar-appointment-${appointment.id}`}
                            onDragStart={(event) => {
                              event.dataTransfer.setData('text/plain', String(appointment.id))
                              event.dataTransfer.effectAllowed = 'move'
                              draggedIdRef.current = appointment.id
                              setDraggingId(appointment.id)
                            }}
                            onDragEnd={() => {
                              draggedIdRef.current = null
                              setDraggingId(null)
                            }}
                            className={cn(
                              'cursor-grab rounded-xl border border-[#8C7BFF]/30 bg-white p-2 shadow-sm transition-opacity active:cursor-grabbing dark:bg-[#1E2022]',
                              draggingId === appointment.id && 'opacity-50'
                            )}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-black tabular-nums text-[#6D5CE7] dark:text-[#C4BAFF]" dir="ltr">
                                {toPersianDigits(aptTimeLabel(appointment.starts_at))}
                              </span>
                              <StatusIcon tone={meta.tone} label={meta.label} size="icon" />
                            </div>
                            <div className="mt-1 truncate text-[11px] font-black text-slate-900 dark:text-slate-100">
                              {contactName(appointment.contact) || `مراجع #${appointment.contact_id}`}
                            </div>
                            <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                              {appointment.service?.name || 'خدمت'}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {slotsData?.is_closed ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-center text-[10px] font-bold text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                      {slotsData.reason || 'تعطیل'}
                    </div>
                  ) : isFetching && !slotsData ? (
                    <Skeleton className="h-16 w-full" />
                  ) : (
                    <div className="space-y-1.5">
                      {(slotsData?.slots ?? [])
                        .filter((slot) => showEmptySlots || !slot.available || dayAppointments.some((a) => aptTimeLabel(a.starts_at) === slotLabel(slot)))
                        .map((slot) => {
                          const label = slotLabel(slot)
                          const isHeld = (slot.held_count ?? 0) > 0 && !slot.available
                          return (
                            <button
                              key={slot.starts_at || label}
                              type="button"
                              disabled={!slot.available}
                              title={slot.reason || undefined}
                              data-testid={`calendar-slot-${day}-${label}`}
                              onClick={() =>
                                openBookModal({
                                  serviceId: filterServiceId,
                                  staffId: filterStaffId,
                                  date: day,
                                  startTime: slot.start_time,
                                })
                              }
                              onDragOver={(event) => {
                                if (slot.available) event.preventDefault()
                              }}
                              onDrop={(event) => handleDropOnSlot(event, day, slot)}
                              className={cn(
                                'flex w-full items-center justify-between gap-1 rounded-xl border px-2.5 py-2 text-[10px] font-bold transition-all',
                                slot.available
                                  ? 'cursor-pointer border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:border-[#8C7BFF] hover:bg-[#8C7BFF]/10 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300'
                                  : isHeld
                                    ? 'cursor-not-allowed border-amber-200 bg-amber-50/70 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300'
                                    : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through dark:border-white/[0.06] dark:bg-[#1E2022]'
                              )}
                            >
                              <span dir="ltr">{label}</span>
                              <span className="flex items-center gap-1">
                                {slot.available ? (
                                  <>ظرفیت {toPersianDigits(slot.remaining_capacity ?? 1)}</>
                                ) : isHeld ? (
                                  <>قفل موقت</>
                                ) : (
                                  <>تکمیل</>
                                )}
                              </span>
                            </button>
                          )
                        })}
                      {!isFetching && (slotsData?.slots?.length ?? 0) === 0 && (
                        <div className="rounded-xl bg-slate-100/70 p-2 text-center text-[10px] text-slate-400 dark:bg-[#1E2022]">
                          اسلاتی ثبت نشده
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24 w-full" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-10 w-10 text-blue-500 stroke-1" />}
          title="نوبتی ثبت نشده است"
          description="اولین نوبت مشتری را با بررسی هوشمند تداخل زمانی ثبت نمایید."
          actionLabel={fa.appointments.bookNew}
          onAction={() => openBookModal()}
        />
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { key: 'confirmed', title: 'تایید شده / در صف پذیرش', tone: 'border-blue-400/50' },
            { key: 'completed', title: 'تکمیل شده (آماده صدور فاکتور)', tone: 'border-emerald-400/50' },
            { key: 'no_show', title: 'عدم حضور / لغو شده', tone: 'border-rose-400/50' },
          ].map((col) => {
            const colItems = appointments.filter((item) =>
              col.key === 'no_show'
                ? item.status === 'no_show' || item.status === 'cancelled'
                : item.status === col.key
            )
            return (
              <div
                key={col.key}
                className={`space-y-3 rounded-2xl border ${col.tone} bg-slate-50/70 p-3.5 dark:bg-slate-900/60`}
              >
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-slate-800">
                  <span className="text-xs font-black text-slate-800 dark:text-white">{col.title}</span>
                  <Badge variant="primary">{toPersianDigits(colItems.length)}</Badge>
                </div>
                {colItems.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-slate-400">موردی وجود ندارد</p>
                ) : (
                  <div className="space-y-2.5">
                    {colItems.map((apt) => {
                      const meta = appointmentStatusMeta(apt.status)
                      return (
                        <Card key={apt.id} className="space-y-2 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {contactName(apt.contact) || 'مراجع'}
                            </span>
                            <span className="font-mono text-[10px] text-blue-600">{apt.booking_number}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <StatusIcon tone={meta.tone} label={meta.label} size="icon" />
                            <span>
                              {apt.service?.name} • {formatJalali(apt.starts_at, true)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800">
                            <span className="text-[11px] font-bold text-emerald-600">
                              {formatToman(apt.total_amount)}
                            </span>
                            <div className="flex gap-1">
                              {apt.status !== 'completed' && (
                                <Button
                                  size="sm"
                                  className="min-h-0 bg-emerald-600 px-2 py-1 text-[10px]"
                                  onClick={() => statusMutation.mutate({ id: apt.id, action: 'complete' })}
                                >
                                  تکمیل
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="secondary"
                                className="min-h-0 px-2 py-1 text-[10px]"
                                onClick={() => issueInvoiceMutation.mutate(apt)}
                              >
                                فاکتور + PDF
                              </Button>
                            </div>
                          </div>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {appointments.map((apt) => {
            const meta = appointmentStatusMeta(apt.status)
            return (
              <Card key={apt.id} data-testid={`appointment-row-${apt.id}`} className="p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {apt.booking_number}
                      </span>
                      <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                        {apt.service?.name || 'خدمت'} — {contactName(apt.contact) || 'مراجع'}
                      </h3>
                      <StatusIcon tone={meta.tone} label={meta.label} size="badge" />
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-blue-500" />
                        {formatJalali(apt.starts_at, true)} ({toPersianDigits(apt.duration_minutes)} دقیقه)
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-amber-500" />
                        کارشناس: {apt.staff?.name || '-'}
                      </span>
                      <span className="font-bold text-emerald-600">مبلغ: {formatToman(apt.total_amount)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setDetailAppointment(apt)}>
                      جزئیات
                    </Button>
                    {apt.status !== 'completed' && (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => statusMutation.mutate({ id: apt.id, action: 'complete' })}
                      >
                        {fa.appointments.completeAction}
                      </Button>
                    )}
                    {apt.status === 'confirmed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<XCircle className="h-3.5 w-3.5 text-rose-500" />}
                        onClick={() => statusMutation.mutate({ id: apt.id, action: 'no-show' })}
                      >
                        {fa.appointments.noShowAction}
                      </Button>
                    )}
                    {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                      <ActionButton
                        tone="danger"
                        confirmMessage="لغو شود؟"
                        successMessage="نوبت لغو شد."
                        onConfirm={() => cancelMutation.mutateAsync(apt.id)}
                        testId={`cancel-appointment-${apt.id}`}
                      >
                        لغو نوبت
                      </ActionButton>
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Receipt className="h-3.5 w-3.5 text-blue-600" />}
                      isLoading={issueInvoiceMutation.isPending}
                      onClick={() => issueInvoiceMutation.mutate(apt)}
                    >
                      {fa.appointments.issueInvoiceAction}
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}

          <PaginationBar
            currentPage={appointmentsData?.current_page ?? page}
            lastPage={appointmentsData?.last_page ?? 1}
            total={appointmentsData?.total}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Two-step booking modal */}
      <Modal
        isOpen={bookModalOpen}
        onClose={() => {
          setBookModalOpen(false)
          setPendingWaitlist(null)
          setBookStep(1)
        }}
        title={fa.appointments.bookNew}
        description="مرحله ۱: انتخاب خدمت، کارشناس و اسلات آزاد — مرحله ۲: مراجع و فرم پذیرش"
        maxWidth="lg"
      >
        <div className="space-y-4">
          <Stepper
            steps={[
              {
                key: 'time',
                label: 'خدمت و زمان',
                short: 'زمان',
                state: bookStep === 2 ? 'done' : 'current',
              },
              {
                key: 'client',
                label: 'مراجع و فرم پذیرش',
                short: 'مراجع',
                state: bookStep === 2 ? 'current' : 'pending',
              },
            ]}
          />

          {formError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              {formError}
            </div>
          )}

          {pendingWaitlist && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
              تبدیل از لیست انتظار: {pendingWaitlist.contact?.first_name} {pendingWaitlist.contact?.last_name}
            </div>
          )}

          {bookStep === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Combobox
                  label={fa.appointments.selectService}
                  options={services.map((service) => ({
                    value: String(service.id),
                    label: service.name,
                    description: `${toPersianDigits(service.duration_minutes || 30)} دقیقه • ${formatToman(service.price)}`,
                  }))}
                  value={modalServiceId}
                  onChange={(value) => {
                    setBookServiceId(value)
                    setSelectedSlotTime('')
                    setSelectedSlotStartsAt('')
                    setHeldInfo(null)
                  }}
                  placeholder="انتخاب خدمت..."
                  clearable={false}
                />
                <Combobox
                  label={fa.appointments.selectStaff}
                  options={staffList.map((member) => ({
                    value: String(member.id),
                    label: member.name,
                    description: member.title || undefined,
                  }))}
                  value={modalStaffId}
                  onChange={(value) => {
                    setBookStaffId(value)
                    setSelectedSlotTime('')
                    setSelectedSlotStartsAt('')
                    setHeldInfo(null)
                  }}
                  placeholder="انتخاب کارشناس..."
                  clearable={false}
                />
              </div>

              <JalaliDatePicker
                label={fa.appointments.selectDate}
                value={bookingDate}
                onChange={(iso) => {
                  setBookingDate(iso)
                  setSelectedSlotTime('')
                  setSelectedSlotStartsAt('')
                  setHeldInfo(null)
                }}
              />

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {fa.appointments.availableSlots}:
                  </label>
                  {modalSlotsData && !modalSlotsData.is_closed && (
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      ظرفیت اسلات: {toPersianDigits(modalSlotsData.capacity_per_slot ?? 1)}
                      {modalSlotsData.work_start && modalSlotsData.work_end
                        ? ` • ساعت کاری ${toPersianDigits(modalSlotsData.work_start)} تا ${toPersianDigits(
                            modalSlotsData.work_end
                          )}`
                        : ''}
                    </span>
                  )}
                </div>

                {modalSlotsLoading ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {[1, 2, 3, 4].map((item) => (
                      <Skeleton key={item} className="h-14 w-full" />
                    ))}
                  </div>
                ) : modalSlotsData?.is_closed ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs font-bold text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                    {modalSlotsData.reason || 'این روز تعطیل است.'}
                  </div>
                ) : modalSlots.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-400 dark:bg-slate-800/40">
                    {fa.appointments.noSlotsAvailable}
                  </div>
                ) : (
                  <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-4">
                    {modalSlots.map((slot) => {
                      const label = slotLabel(slot)
                      const active = selectedSlotTime === label
                      return (
                        <button
                          key={slot.starts_at || label}
                          type="button"
                          disabled={!slot.available}
                          title={slot.reason || undefined}
                          data-testid={`modal-slot-${label}`}
                          onClick={() => selectModalSlot(slot)}
                          className={cn(
                            'rounded-xl border px-2 py-2 text-center text-xs font-bold transition-all',
                            !slot.available
                              ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-600'
                              : active
                                ? 'cursor-pointer border-[#8C7BFF] bg-[#8C7BFF] text-white shadow-sm'
                                : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-[#8C7BFF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          )}
                        >
                          <span className="block font-mono" dir="ltr">
                            {label}
                          </span>
                          <span className="mt-0.5 block text-[9px] font-medium opacity-80">
                            {slot.available
                              ? `ظرفیت ${toPersianDigits(slot.remaining_capacity ?? 1)}`
                              : (slot.held_count ?? 0) > 0
                                ? 'قفل موقت'
                                : 'تکمیل'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {selectedSlotTime && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-600 dark:bg-[#26282B] dark:text-slate-300">
                  <span>
                    اسلات انتخابی: {toPersianDigits(bookingDate)} — {toPersianDigits(selectedSlotTime)}
                  </span>
                  {heldInfo && heldInfo.starts_at === selectedSlotStartsAt && (
                    <HoldCountdown
                      expiresAt={heldInfo.expires_at}
                      onExpire={() => {
                        setHeldInfo(null)
                        notify.warning('قفل موقت اسلات منقضی شد. لطفاً دوباره انتخاب کنید.')
                      }}
                    />
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button type="button" variant="outline" onClick={() => setBookModalOpen(false)}>
                  {fa.common.cancel}
                </Button>
                <Button type="button" onClick={goToStepTwo} disabled={!selectedSlotTime}>
                  مرحله بعد
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBookSubmit} className="space-y-4">
              <dl className="grid grid-cols-2 gap-2.5">
                <Fact label="خدمت" stacked>
                  {modalService?.name || '-'}
                </Fact>
                <Fact label="کارشناس" stacked>
                  {modalStaff?.name || '-'}
                </Fact>
                <Fact label="تاریخ و ساعت" stacked>
                  {toPersianDigits(bookingDate)} — {toPersianDigits(selectedSlotTime)}
                </Fact>
                <Fact label="مبلغ" stacked>
                  {formatToman(modalService?.price ?? 0)}
                </Fact>
              </dl>

              <Combobox
                label={fa.appointments.selectContact}
                options={contacts.map((contact) => ({
                  value: String(contact.id),
                  label: contactName(contact),
                  description: contact.phone_primary ? toPersianDigits(contact.phone_primary) : undefined,
                }))}
                value={contactId || String(contacts[0]?.id || '')}
                onChange={setContactId}
                placeholder="جستجوی مراجع..."
                testId="booking-contact-combobox"
              />

              {(modalService?.booking_form_schema ?? []).length > 0 && (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-[#26282B]/60">
                  <div className="text-xs font-black text-slate-800 dark:text-slate-200">
                    فرم اختصاصی خدمت ({toPersianDigits((modalService?.booking_form_schema ?? []).length)} فیلد)
                  </div>
                  {(modalService?.booking_form_schema ?? []).map((field) => {
                    const value = formResponses[field.label] ?? ''
                    const update = (next: string) =>
                      setFormResponses((current) => ({ ...current, [field.label]: next }))
                    if (field.type === 'textarea') {
                      const fieldId = `intake-${field.label}`
                      return (
                        <div key={field.label} className="text-right">
                          <label htmlFor={fieldId} className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                            {field.label}
                            {field.required && <span className="text-rose-500"> *</span>}
                          </label>
                          <textarea
                            id={fieldId}
                            rows={2}
                            value={value}
                            required={field.required}
                            onChange={(event) => update(event.target.value)}
                            className="w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#8C7BFF] focus:ring-2 focus:ring-[#8C7BFF]/25 dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
                          />
                        </div>
                      )
                    }
                    if (field.type === 'select') {
                      return (
                        <div key={field.label} className="space-y-1.5">
                          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                            {field.label}
                            {field.required && <span className="text-rose-500"> *</span>}
                          </span>
                          <Dropdown
                            ariaLabel={field.label}
                            options={(field.options?.length ? field.options : ['بله', 'خیر']).map((option) => ({
                              value: option,
                              label: option,
                            }))}
                            value={value}
                            onChange={update}
                            placeholder="انتخاب کنید..."
                          />
                        </div>
                      )
                    }
                    if (field.type === 'checkbox') {
                      return (
                        <label key={field.label} className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={value === 'بله'}
                            onChange={(event) => update(event.target.checked ? 'بله' : 'خیر')}
                          />
                          {field.label}
                        </label>
                      )
                    }
                    return (
                      <Input
                        key={field.label}
                        label={`${field.label}${field.required ? ' *' : ''}`}
                        type={field.type === 'number' ? 'number' : 'text'}
                        dir={field.type === 'number' ? 'ltr' : undefined}
                        value={value}
                        required={field.required}
                        onChange={(event) => update(event.target.value)}
                      />
                    )
                  })}
                </div>
              )}

              <div className="text-right">
                <label htmlFor="booking-notes" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  توضیحات نوبت (اختیاری)
                </label>
                <textarea
                  id="booking-notes"
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="توضیحات پذیرش یا درخواست مشتری..."
                  className="w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#8C7BFF] focus:ring-2 focus:ring-[#8C7BFF]/25 dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button type="button" variant="outline" onClick={() => setBookStep(1)}>
                  بازگشت
                </Button>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="ghost" onClick={() => setBookModalOpen(false)}>
                    {fa.common.cancel}
                  </Button>
                  <Button type="submit" isLoading={bookMutation.isPending}>
                    ثبت نهایی نوبت
                  </Button>
                </div>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Appointment detail modal */}
      <Modal
        isOpen={Boolean(detailAppointment)}
        onClose={() => setDetailAppointment(null)}
        title="جزئیات نوبت"
        maxWidth="lg"
      >
        {detailAppointment && (
          <div className="space-y-4">
            <DetailHero
              tile={<Calendar className="h-7 w-7" />}
              status={appointmentStatusMeta(detailAppointment.status)}
              title={`${detailAppointment.service?.name || 'خدمت'} — ${contactName(detailAppointment.contact) || 'مراجع'}`}
              meta={
                <>
                  <span className="font-mono">{detailAppointment.booking_number}</span>
                  <span>{formatJalali(detailAppointment.starts_at, true)}</span>
                </>
              }
              amountLabel="مبلغ کل"
              amount={formatToman(detailAppointment.total_amount)}
              note={detailAppointment.notes || undefined}
            />
            <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4 dark:divide-white/[0.06] dark:border-white/[0.08]">
              <Fact label="کارشناس" copyValue={detailAppointment.staff?.name || undefined}>
                {detailAppointment.staff?.name || '-'}
              </Fact>
              <Fact label="مراجع" copyValue={detailAppointment.contact?.phone_primary || undefined}>
                {contactName(detailAppointment.contact) || '-'}
              </Fact>
              <Fact label="شماره نوبت" ltr copyValue={detailAppointment.booking_number}>
                {detailAppointment.booking_number}
              </Fact>
              <Fact label="مدت زمان">{toPersianDigits(detailAppointment.duration_minutes)} دقیقه</Fact>
              <Fact label="منبع">{detailAppointment.source || '-'}</Fact>
              {detailAppointment.form_responses &&
                Object.entries(detailAppointment.form_responses).map(([key, value]) => (
                  <Fact key={key} label={key}>
                    {String(value)}
                  </Fact>
                ))}
            </dl>
            <div className="flex flex-wrap justify-end gap-2">
              {detailAppointment.status !== 'cancelled' && detailAppointment.status !== 'completed' && (
                <ActionButton
                  tone="danger"
                  confirmMessage="لغو شود؟"
                  successMessage="نوبت لغو شد."
                  onConfirm={async () => {
                    await cancelMutation.mutateAsync(detailAppointment.id)
                    setDetailAppointment(null)
                  }}
                >
                  لغو نوبت
                </ActionButton>
              )}
              <Button size="sm" variant="outline" onClick={() => setDetailAppointment(null)}>
                بستن
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Service Modal */}
      <Modal
        isOpen={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        title={fa.appointments.addService}
        maxWidth="lg"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            createServiceMutation.mutate()
          }}
          className="space-y-4"
        >
          <Input
            label="عنوان خدمت"
            value={srvName}
            onChange={(event) => setSrvName(event.target.value)}
            placeholder="مثال: ویزیت تخصصی"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="مدت زمان (دقیقه)"
              type="number"
              dir="ltr"
              value={srvDuration}
              onChange={(event) => setSrvDuration(event.target.value)}
              required
            />
            <Input
              label="زمان تنفس بین نوبت (دقیقه)"
              type="number"
              dir="ltr"
              value={srvBuffer}
              onChange={(event) => setSrvBuffer(event.target.value)}
              required
            />
            <Input
              label="بافر قبل از نوبت (دقیقه)"
              type="number"
              dir="ltr"
              value={srvBufferBefore}
              onChange={(event) => setSrvBufferBefore(event.target.value)}
            />
            <Input
              label="بافر بعد از نوبت (دقیقه)"
              type="number"
              dir="ltr"
              value={srvBufferAfter}
              onChange={(event) => setSrvBufferAfter(event.target.value)}
            />
            <Input
              label="ظرفیت هر اسلات"
              type="number"
              dir="ltr"
              value={srvCapSlot}
              onChange={(event) => setSrvCapSlot(event.target.value)}
            />
            <Input
              label="ظرفیت روزانه (اختیاری)"
              type="number"
              dir="ltr"
              value={srvCapDay}
              onChange={(event) => setSrvCapDay(event.target.value)}
            />
          </div>
          <Input
            label="تعرفه خدمت (تومان)"
            type="number"
            dir="ltr"
            value={srvPrice}
            onChange={(event) => setSrvPrice(event.target.value)}
            required
          />

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-[#26282B]/60">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-slate-800 dark:text-slate-200">فرم پذیرش اختصاصی خدمت</div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  این فیلدها هنگام ثبت نوبت در مرحله دوم نمایش داده می‌شوند.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSrvFields((current) => [...current, { label: '', type: 'text', required: false }])}
                className="rounded-full border border-[#8C7BFF]/30 bg-[#8C7BFF]/10 px-3 py-1.5 text-[11px] font-bold text-[#6D5CE7] dark:text-[#C4BAFF]"
              >
                افزودن فیلد
              </button>
            </div>
            {srvFields.map((field, index) => (
              <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  aria-label={`عنوان فیلد ${index + 1}`}
                  value={field.label}
                  placeholder="عنوان فیلد (مثلاً حساسیت دارویی)"
                  onChange={(event) =>
                    setSrvFields((current) =>
                      current.map((item, idx) => (idx === index ? { ...item, label: event.target.value } : item))
                    )
                  }
                  className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#8C7BFF] dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
                />
                <Select
                  aria-label={`نوع فیلد ${index + 1}`}
                  value={field.type}
                  onChange={(event) =>
                    setSrvFields((current) =>
                      current.map((item, idx) => (idx === index ? { ...item, type: event.target.value } : item))
                    )
                  }
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-200"
                >
                  <option value="text">متن</option>
                  <option value="textarea">متن بلند</option>
                  <option value="number">عدد</option>
                  <option value="select">انتخابی</option>
                  <option value="checkbox">بله / خیر</option>
                </Select>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(event) =>
                      setSrvFields((current) =>
                        current.map((item, idx) => (idx === index ? { ...item, required: event.target.checked } : item))
                      )
                    }
                  />
                  الزامی
                </label>
                <button
                  type="button"
                  aria-label={`حذف فیلد ${index + 1}`}
                  onClick={() => setSrvFields((current) => current.filter((_, idx) => idx !== index))}
                  className="rounded-full px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                >
                  حذف
                </button>
              </div>
            ))}
            {srvFields.length === 0 && (
              <p className="text-[11px] text-slate-400">هنوز فیلدی اضافه نشده است.</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setServiceModalOpen(false)}>
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={createServiceMutation.isPending}>
              {fa.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Staff Modal */}
      <Modal
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title={fa.appointments.addStaff}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            createStaffMutation.mutate()
          }}
          className="space-y-4"
        >
          <Input
            label="نام و نام خانوادگی کارشناس / پزشک"
            value={stfName}
            onChange={(event) => setStfName(event.target.value)}
            required
          />
          <Input
            label="سمت / تخصص"
            value={stfTitle}
            onChange={(event) => setStfTitle(event.target.value)}
          />
          <IranianIdentityInput
            kind="mobile"
            label="شماره موبایل کارشناس"
            value={stfPhone}
            onChange={setStfPhone}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStaffModalOpen(false)}>
              {fa.common.cancel}
            </Button>
            <Button type="submit" isLoading={createStaffMutation.isPending}>
              {fa.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <InvoiceReceiptPrinter
        invoiceId={receiptInvoiceId}
        isOpen={!!receiptInvoiceId}
        onClose={() => {}}
      />

      <InvoicePdfPreviewModal
        invoiceId={pdfPreviewId}
        isOpen={!!pdfPreviewId}
        onClose={() => setPdfPreviewId(null)}
      />
    </div>
  )
}
