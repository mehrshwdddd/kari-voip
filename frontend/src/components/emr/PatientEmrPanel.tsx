import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import { ClipboardDocumentListIcon, LockClosedIcon, PlusIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { notify } from '../../lib/notify'
import { formatJalali } from '../../lib/jalali'

interface ClinicalVisit {
  id: number
  visit_type: string
  chief_complaint: string
  diagnosis?: string
  treatment_plan?: string
  follow_up_instructions?: string
  version: number
  doctor?: { id: number; name: string }
  created_at: string
}

export const PatientEmrPanel: React.FC<{ contactId: number }> = ({ contactId }) => {
  const queryClient = useQueryClient()
  const [chiefComplaint, setChiefComplaint] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [treatmentPlan, setTreatmentPlan] = useState('')
  const [followUp, setFollowUp] = useState('')

  const { data, isError, error } = useQuery<{ data: ClinicalVisit[] }>({
    queryKey: ['patient-emr', contactId],
    queryFn: async () => {
      const res = await apiClient.get(`/patients/${contactId}/clinical-visits`)
      return res.data
    },
    retry: false,
  })

  const createVisitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/patients/${contactId}/clinical-visits`, {
        chief_complaint: chiefComplaint,
        diagnosis: diagnosis || null,
        treatment_plan: treatmentPlan || null,
        follow_up_instructions: followUp || null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-emr', contactId] })
      setChiefComplaint('')
      setDiagnosis('')
      setTreatmentPlan('')
      setFollowUp('')
      notify.success('گزارش ویزیت بالینی ثبت و در Audit Log ذخیره شد')
    },
    onError: (err: any) => notify.error(err.response?.data?.message || 'خطا در ثبت ویزیت'),
  })

  if (isError && (error as any)?.response?.status === 403) {
    return (
      <Card className="p-6 text-center space-y-2" dir="rtl">
        <LockClosedIcon className="h-8 w-8 mx-auto text-rose-500" />
        <div className="text-xs font-black text-slate-900 dark:text-white">
          پرونده بالینی محافظت‌شده (Light EMR)
        </div>
        <p className="text-[11px] text-slate-500">
          مشاهده جزئیات بالینی بیمار صرفاً برای پزشکان و کادر درمان مجاز است.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-4" dir="rtl">
      <Card className="p-4 space-y-3">
        <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
          <ClipboardDocumentListIcon className="h-4 w-4 text-blue-600" />
          ثبت ویزیت بالینی جدید (Light EMR — بدون تداخل با نسخه بیمه)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            placeholder="شکایت اصلی بیمار (Chief Complaint) *"
            value={chiefComplaint}
            onChange={(e) => setChiefComplaint(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            placeholder="تشخیص اولیه / ارزیابی"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            placeholder="طرح درمان و اقدامات انجام‌شده"
            value={treatmentPlan}
            onChange={(e) => setTreatmentPlan(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <input
            placeholder="دستورات پیگیری و جلسه بعدی"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="primary"
            isDisabled={!chiefComplaint.trim() || createVisitMutation.isPending}
            onPress={() => createVisitMutation.mutate()}
          >
            <PlusIcon className="h-4 w-4" />
            ثبت گزارش ویزیت
          </Button>
        </div>
      </Card>

      <div className="space-y-2.5">
        {(data?.data ?? []).map((v) => (
          <Card key={v.id} className="p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-900 dark:text-white">{v.chief_complaint}</span>
              <div className="flex items-center gap-1.5">
                <Chip size="sm" variant="soft" color="accent">نسخه {v.version}</Chip>
                <span className="text-[10px] text-slate-400">{formatJalali(v.created_at)}</span>
              </div>
            </div>
            {v.diagnosis && <div className="text-[11px] text-slate-600 dark:text-slate-300">تشخیص: {v.diagnosis}</div>}
            {v.treatment_plan && <div className="text-[11px] text-slate-600 dark:text-slate-300">طرح درمان: {v.treatment_plan}</div>}
            {v.follow_up_instructions && <div className="text-[11px] text-emerald-600">پیگیری: {v.follow_up_instructions}</div>}
          </Card>
        ))}
      </div>
    </div>
  )
}
