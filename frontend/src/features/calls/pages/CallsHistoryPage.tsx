import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PhoneArrowDownLeftIcon,
  PhoneArrowUpRightIcon,
  PhoneIcon,
  PhoneXMarkIcon,
  ClockIcon,
  SpeakerWaveIcon,
  ArrowDownTrayIcon,
  ClipboardDocumentCheckIcon,
} from '@heroicons/react/24/outline'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Badge } from '../../../components/ui/Badge'
import { Modal } from '../../../components/ui/Modal'
import { EmptyState } from '../../../components/ui/EmptyState'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { ResponsiveFilterBar } from '../../../components/ui/ResponsiveFilterBar'
import { toPersianDigits } from '../../../lib/numerals'
import { formatJalali } from '../../../lib/jalali'
import { fa } from '../../../i18n/fa'
import type { Call, PaginatedResponse } from '../../../types'
import { Select } from '../../../components/ui/Select'

export const CallsHistoryPage: React.FC = () => {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [direction, setDirection] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [audioModalUrl, setAudioModalUrl] = useState<string | null>(null)
  const [audioDownloadUrl, setAudioDownloadUrl] = useState<string | null>(null)
  const [audioCallInfo, setAudioCallInfo] = useState<Call | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [qaCall, setQaCall] = useState<Call | null>(null)
  const [qaTranscript, setQaTranscript] = useState('')
  const [qaError, setQaError] = useState<string | null>(null)
  const [qaSuccess, setQaSuccess] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery<PaginatedResponse<Call>>({
    queryKey: ['calls-history', search, direction, status, page],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('page', String(page))
      if (search) params.append('search', search)
      if (direction) params.append('direction', direction)
      if (status) params.append('status', status)
      const res = await apiClient.get(`/calls?${params.toString()}`)
      return res.data
    },
  })

  const { data: qaHistory } = useQuery<{ data: Array<{ id: number; score: number; engine: string; summary?: string | null; criteria?: Record<string, boolean> | null }> }>({
    queryKey: ['call-qa', qaCall?.id],
    queryFn: async () => (await apiClient.get(`/calls/${qaCall?.id}/qa`)).data,
    enabled: !!qaCall,
    retry: false,
  })

  const qaMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/calls/${qaCall?.id}/qa`, {
        transcript: qaTranscript.trim() || undefined,
      })
      return res.data
    },
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['call-qa', qaCall?.id] })
      setQaSuccess(res.message || 'ارزیابی کیفیت تماس ثبت شد.')
      setQaError(null)
      setQaTranscript('')
    },
    onError: (err: unknown) => {
      const apiError = err as { response?: { data?: { message?: string } } }
      setQaError(apiError.response?.data?.message || 'ثبت ارزیابی کیفیت تماس ناموفق بود.')
      setQaSuccess(null)
    },
  })

  const handlePlayRecording = async (call: Call) => {
    setAudioError(null)
    try {
      const res = await apiClient.get(`/calls/${call.id}/recording`)
      setAudioCallInfo(call)
      setAudioModalUrl(res.data.recording_url)
      setAudioDownloadUrl(res.data.download_url || res.data.recording_url)
    } catch (err: any) {
      setAudioError(
        err.response?.data?.message ||
          'شما مجوز دسترسی به فایل‌های ضبط‌شده را ندارید (خطای 403).'
      )
    }
  }

  const handleDownloadRecording = async (call: Call) => {
    setAudioError(null)
    try {
      const res = await apiClient.get(`/calls/${call.id}/recording`)
      const url = res.data.download_url || `${res.data.recording_url}&download=1`
      const link = document.createElement('a')
      link.href = url
      link.download = `voicereach-call-${call.id}.wav`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err: any) {
      setAudioError(
        err.response?.data?.message ||
          'خطا در دریافت لینک دانلود فایل صوتی.'
      )
    }
  }

  const calls = data?.data || []
  const stats = data?.stats

  const renderStatusBadge = (st: Call['status']) => {
    switch (st) {
      case 'ringing':
        return <Badge variant="warning">{fa.calls.statusRinging}</Badge>
      case 'active':
        return <Badge variant="success">{fa.calls.statusActive}</Badge>
      case 'on_hold':
        return <Badge variant="primary">{fa.calls.statusOnHold}</Badge>
      case 'transferred':
        return <Badge variant="primary">{fa.calls.statusTransferred}</Badge>
      case 'missed':
        return <Badge variant="danger">{fa.calls.statusMissed}</Badge>
      case 'failed':
        return <Badge variant="danger">{fa.calls.statusFailed}</Badge>
      default:
        return <Badge variant="neutral">{fa.calls.statusEnded}</Badge>
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">
            {fa.calls.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {fa.calls.subtitle}
          </p>
        </div>
        <Button
          size="md"
          icon={<PhoneIcon className="h-4 w-4" />}
          onClick={() => navigate('/workspace')}
        >
          {fa.nav.workspace}
        </Button>
      </div>

      {audioError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-400">
          {audioError}
        </div>
      )}

      {/* Compact Mobile 2-Column / Desktop 3-Column KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
        <Card className="flex items-center justify-between p-3.5 sm:p-5">
          <div>
            <span className="text-[11px] sm:text-xs text-slate-500">{fa.calls.totalCallsStat}</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
              {toPersianDigits(stats?.total_calls ?? calls.length)}
            </div>
          </div>
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
            <PhoneIcon className="h-5 w-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between p-3.5 sm:p-5">
          <div>
            <span className="text-[11px] sm:text-xs text-slate-500">{fa.calls.missedCallsStat}</span>
            <div className="text-xl sm:text-2xl font-black text-rose-600 mt-1">
              {toPersianDigits(stats?.missed_calls ?? 0)}
            </div>
          </div>
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600">
            <PhoneXMarkIcon className="h-5 w-5" />
          </div>
        </Card>

        <Card className="col-span-2 sm:col-span-1 flex items-center justify-between p-3.5 sm:p-5">
          <div>
            <span className="text-[11px] sm:text-xs text-slate-500">{fa.calls.avgDurationStat}</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
              {toPersianDigits(stats?.avg_duration ?? 0)} ثانیه
            </div>
          </div>
          <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
            <ClockIcon className="h-5 w-5" />
          </div>
        </Card>
      </div>

      {/* Mobile Icon-Only Filter Sheet + Desktop Inline Filters */}
      <ResponsiveFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val)
          setPage(1)
        }}
        searchPlaceholder={fa.calls.searchPlaceholder}
        activeFilterCount={Number(Boolean(direction)) + Number(Boolean(status))}
        onClearFilters={() => {
          setDirection('')
          setStatus('')
          setPage(1)
        }}
      >
        <Select
          value={direction}
          onChange={(e) => {
            setDirection(e.target.value)
            setPage(1)
          }}
          className="w-full sm:w-auto min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="">{fa.calls.allDirections}</option>
          <option value="inbound">{fa.calls.inbound}</option>
          <option value="outbound">{fa.calls.outbound}</option>
        </Select>

        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="w-full sm:w-auto min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="">{fa.calls.allStatuses}</option>
          <option value="ended">{fa.calls.statusEnded}</option>
          <option value="active">{fa.calls.statusActive}</option>
          <option value="missed">{fa.calls.statusMissed}</option>
          <option value="transferred">{fa.calls.statusTransferred}</option>
        </Select>
      </ResponsiveFilterBar>

      {/* Calls Table */}
      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">{fa.common.loading}</div>
        ) : calls.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={fa.calls.noCallsFound}
              actionLabel={fa.nav.workspace}
              onAction={() => navigate('/workspace')}
            />
          </div>
        ) : (
          <>
            <div className="space-y-3 p-3 md:hidden">
              {calls.map((call) => (
                <div
                  key={call.id}
                  data-testid="call-mobile-card"
                  className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-[#181A1C]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {call.direction === 'inbound' ? (
                        <>
                          <PhoneArrowDownLeftIcon className="h-4 w-4 text-emerald-600" />
                          <span className="text-emerald-700 dark:text-emerald-400">ورودی</span>
                        </>
                      ) : (
                        <>
                          <PhoneArrowUpRightIcon className="h-4 w-4 text-blue-600" />
                          <span className="text-blue-700 dark:text-blue-400">خروجی</span>
                        </>
                      )}
                    </div>
                    {renderStatusBadge(call.status)}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      {call.contact ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/contacts/${call.contact!.id}`)}
                          className="text-right transition-colors hover:text-blue-600"
                        >
                          <div className="truncate text-sm font-black text-slate-900 dark:text-slate-100">
                            {call.contact.first_name} {call.contact.last_name}
                          </div>
                          <div className="text-[11px] text-slate-400" dir="ltr">
                            {toPersianDigits(call.caller_number)}
                          </div>
                        </button>
                      ) : (
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-200" dir="ltr">
                          {toPersianDigits(
                            call.direction === 'inbound' ? call.caller_number : call.callee_number
                          )}
                        </div>
                      )}
                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {formatJalali(call.started_at, true)} • {toPersianDigits(call.duration_seconds)} ثانیه
                        {call.user?.name ? ` • ${call.user.name}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {call.has_recording && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePlayRecording(call)}
                        >
                          پخش
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDownloadRecording(call)}
                        >
                          دانلود
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setQaCall(call)
                        setQaTranscript('')
                        setQaError(null)
                        setQaSuccess(null)
                      }}
                    >
                      ارزیابی کیفیت
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3.5">نوع / جهت</th>
                    <th className="px-4 py-3.5">مخاطب / شماره</th>
                    <th className="px-4 py-3.5">وضعیت</th>
                    <th className="px-4 py-3.5">{fa.calls.duration}</th>
                    <th className="px-4 py-3.5">{fa.calls.agent}</th>
                    <th className="px-4 py-3.5">زمان</th>
                    <th className="px-4 py-3.5 text-center">{fa.calls.recording}</th>
                    <th className="px-4 py-3.5 text-center">ارزیابی کیفیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {calls.map((call) => (
                    <tr
                      key={call.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5 font-bold">
                          {call.direction === 'inbound' ? (
                            <>
                              <PhoneArrowDownLeftIcon className="h-4 w-4 text-emerald-600" />
                              <span className="text-emerald-700 dark:text-emerald-400">ورودی</span>
                            </>
                          ) : (
                            <>
                              <PhoneArrowUpRightIcon className="h-4 w-4 text-blue-600" />
                              <span className="text-blue-700 dark:text-blue-400">خروجی</span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {call.contact ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/contacts/${call.contact!.id}`)}
                            className="text-right hover:text-blue-600 transition-colors cursor-pointer"
                          >
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              {call.contact.first_name} {call.contact.last_name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {toPersianDigits(call.caller_number)}
                            </div>
                          </button>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300 font-bold">
                            {toPersianDigits(
                              call.direction === 'inbound' ? call.caller_number : call.callee_number
                            )}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">{renderStatusBadge(call.status)}</td>

                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                        {toPersianDigits(call.duration_seconds)} ثانیه
                      </td>

                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                        {call.user?.name || '-'}
                      </td>

                      <td className="px-4 py-3.5 text-slate-500 text-[11px]">
                        {formatJalali(call.started_at, true)}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        {call.has_recording ? (
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              icon={<SpeakerWaveIcon className="h-3.5 w-3.5 text-blue-600" />}
                              onClick={() => handlePlayRecording(call)}
                            >
                              پخش
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<ArrowDownTrayIcon className="h-3.5 w-3.5 text-emerald-600" />}
                              onClick={() => handleDownloadRecording(call)}
                            >
                              دانلود
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">ندارد</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<ClipboardDocumentCheckIcon className="h-3.5 w-3.5 text-indigo-600" />}
                          onClick={() => {
                            setQaCall(call)
                            setQaTranscript('')
                            setQaError(null)
                            setQaSuccess(null)
                          }}
                        >
                          ارزیابی کیفیت
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={data?.current_page ?? page}
              lastPage={data?.last_page ?? 1}
              total={data?.total}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      {/* Signed Recording Audio Modal (Responsive Bottom Sheet on Mobile) */}
      <Modal
        isOpen={!!audioModalUrl}
        onClose={() => {
          setAudioModalUrl(null)
          setAudioDownloadUrl(null)
          setAudioCallInfo(null)
        }}
        title={fa.calls.playRecording}
        description={
          audioCallInfo
            ? `ضبط مکالمه شماره ${toPersianDigits(audioCallInfo.caller_number)} (لینک رمزنگاری‌شده موقت)`
            : ''
        }
      >
        {audioModalUrl && (
          <div className="space-y-4 py-2">
            <audio controls autoPlay src={audioModalUrl} className="w-full rounded-xl" />
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] text-slate-400">
                لینک Signed URL تا ۱۵ دقیقه معتبر است.
              </p>
              {audioDownloadUrl && (
                <a
                  href={audioDownloadUrl}
                  download={`voicereach-call-${audioCallInfo?.id ?? 'audio'}.wav`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white transition-colors"
                >
                  <ArrowDownTrayIcon className="h-4 w-4" />
                  دانلود فایل صوتی
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Call Quality Assurance Modal */}
      <Modal
        isOpen={!!qaCall}
        onClose={() => setQaCall(null)}
        title="ارزیابی کیفیت تماس (Call QA)"
        description={qaCall ? `تماس شماره ${toPersianDigits(qaCall.caller_number)}` : ''}
      >
        {qaCall && (
          <div className="space-y-4 py-2" dir="rtl">
            {qaSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                {qaSuccess}
              </div>
            )}
            {qaError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                {qaError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                متن پیاده‌شده مکالمه (اختیاری)
              </label>
              <textarea
                rows={3}
                value={qaTranscript}
                onChange={(e) => setQaTranscript(e.target.value)}
                placeholder="متن مکالمه را در صورت وجود وارد کنید..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <Button
                size="sm"
                isLoading={qaMutation.isPending}
                onClick={() => qaMutation.mutate()}
              >
                ثبت ارزیابی
              </Button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-black text-slate-900 dark:text-slate-100">ارزیابی‌های ثبت‌شده</div>
              {(qaHistory?.data ?? []).length === 0 ? (
                <div className="text-[11px] text-slate-400">هنوز ارزیابی برای این تماس ثبت نشده است.</div>
              ) : (
                (qaHistory?.data ?? []).map((item) => (
                  <div
                    key={item.id}
                    data-testid="call-qa-item"
                    className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-indigo-600">
                        امتیاز {toPersianDigits(item.score)} از ۱۰۰
                      </span>
                      <Badge variant="neutral">{item.engine}</Badge>
                    </div>
                    {item.summary && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.summary}</div>
                    )}
                    {item.criteria && Object.keys(item.criteria).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {Object.entries(item.criteria).map(([key, passed]) => (
                          <Badge key={key} variant={passed ? 'success' : 'danger'}>
                            {key}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
