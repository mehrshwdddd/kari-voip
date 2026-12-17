import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Smile, Star } from 'lucide-react'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'

interface Survey {
  token: string
  status: 'pending' | 'sent' | 'responded' | 'expired'
  score?: number | null
  comment?: string | null
  contact_name?: string
}

export const FeedbackPage: React.FC = () => {
  const { token } = useParams<{ token: string }>()
  const [score, setScore] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  const { data, isLoading } = useQuery<{ survey: Survey }>({
    queryKey: ['public-feedback', token],
    queryFn: async () => {
      const res = await apiClient.get(`/feedback/${token}`)
      return res.data
    },
    enabled: !!token,
  })

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/feedback/${token}`, { score, comment: comment.trim() || null })
      return res.data
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'ثبت نظر ناموفق بود.'),
  })

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">در حال بارگذاری...</div>
  }

  const survey = data?.survey
  if (!survey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
        <Card className="max-w-md w-full p-8 text-center">
          <h1 className="text-lg font-black text-slate-900">لینک نظرسنجی معتبر نیست</h1>
          <p className="text-xs text-slate-500 mt-2">لطفاً از لینک ارسال‌شده در پیامک استفاده کنید.</p>
        </Card>
      </div>
    )
  }

  const isDone = survey.status === 'responded' || submitMutation.isSuccess

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
      <Card className="max-w-lg w-full p-8 space-y-5">
        {isDone ? (
          <div className="text-center space-y-3 py-4">
            <Smile className="h-14 w-14 text-emerald-500 mx-auto" />
            <h1 className="text-lg font-black text-slate-900">از نظر شما سپاسگزاریم</h1>
            <p className="text-xs text-slate-500">نظر شما به بهترشدن خدمات ما کمک می‌کند.</p>
          </div>
        ) : (
          <>
            <div className="text-center">
              <Star className="h-8 w-8 text-amber-500 mx-auto mb-2" />
              <h1 className="text-lg font-black text-slate-900 dark:text-slate-100">
                تجربه مراجعه خود را چطور ارزیابی می‌کنید؟
              </h1>
              {survey.contact_name && (
                <p className="text-xs text-slate-500 mt-1">{survey.contact_name} عزیز، به کیفیت خدمات ما از ۰ تا ۱۰ امتیاز دهید.</p>
              )}
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5" dir="ltr">
              {Array.from({ length: 11 }, (_, i) => i).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setScore(value)}
                  className={`h-10 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    score === value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>

            <div className="flex justify-between text-[11px] text-slate-400" dir="ltr">
              <span>اصلاً راضی نبودم</span>
              <span>خیلی راضی بودم</span>
            </div>

            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="اگر توضیح بیشتری دارید بنویسید (اختیاری)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs"
            />

            {error && <div className="text-xs text-rose-600">{error}</div>}

            <Button
              className="w-full"
              isLoading={submitMutation.isPending}
              disabled={score === null}
              onClick={() => submitMutation.mutate()}
            >
              ثبت نظر
            </Button>
          </>
        )}
      </Card>
    </div>
  )
}
