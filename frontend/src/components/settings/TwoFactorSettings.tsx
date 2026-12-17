import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@heroui/react'
import {
  ShieldCheckIcon,
  CheckCircleIcon,
  ClipboardDocumentIcon,
  KeyIcon,
} from '@heroicons/react/24/outline'
import { apiClient as api } from '../../lib/api/client'
import { useAuthStore } from '../../stores/authStore'
import { PersianOtpInput } from '../vibefarsi/PersianOtpInput'

interface TwoFactorEnrollment {
  secret: string
  otpauth_uri: string
  recovery_codes: string[]
}

export const TwoFactorSettings: React.FC = () => {
  const queryClient = useQueryClient()
  const { updateUser } = useAuthStore()

  const [enrollment, setEnrollment] = useState<TwoFactorEnrollment | null>(null)
  const [confirmCode, setConfirmCode] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )
  const [copied, setCopied] = useState<string | null>(null)

  const { data: isEnabledData, isLoading } = useQuery<boolean>({
    queryKey: ['auth-me-2fa'],
    queryFn: async () => {
      const res = await api.get('/auth/me')
      return Boolean(res.data?.user?.is_2fa_enabled)
    },
  })

  const isEnabled = Boolean(isEnabledData)

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      setFeedback({ type: 'error', text: 'کپی به کلیپ‌بورد ممکن نشد. کد را دستی کپی کنید.' })
    }
  }

  const enableMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/auth/2fa/enable')
      return res.data
    },
    onSuccess: (res) => {
      setEnrollment({
        secret: String(res.secret ?? ''),
        otpauth_uri: String(res.otpauth_uri ?? ''),
        recovery_codes: Array.isArray(res.recovery_codes) ? res.recovery_codes : [],
      })
      setConfirmCode('')
      setFeedback({ type: 'success', text: res.message || 'کلید دو مرحله‌ای ساخته شد.' })
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'ساخت کلید دو مرحله‌ای ناموفق بود.',
      })
    },
  })

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/auth/2fa/confirm', { code: confirmCode })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['auth-me-2fa'] })
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      updateUser({ is_2fa_enabled: true })
      setEnrollment(null)
      setConfirmCode('')
      setFeedback({
        type: 'success',
        text: res.message || 'احراز هویت دو مرحله‌ای با موفقیت فعال شد.',
      })
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text:
          err.response?.data?.errors?.code?.[0] ||
          err.response?.data?.message ||
          'کد دو مرحله‌ای نامعتبر است.',
      })
    },
  })

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
          <ShieldCheckIcon className="h-5 w-5 text-blue-600" />
          <span>احراز هویت دو مرحله‌ای (2FA)</span>
        </div>
        {!isLoading && (
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
              isEnabled
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
          >
            {isEnabled ? 'فعال' : 'غیرفعال'}
          </span>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'
          }`}
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-slate-400">در حال بررسی وضعیت احراز هویت دو مرحله‌ای...</p>
      ) : isEnabled ? (
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          احراز هویت دو مرحله‌ای برای حساب شما فعال است. در زمان ورود، پس از رمز عبور باید کد ۶ رقمی
          اپلیکیشن احراز هویت را وارد کنید.
        </p>
      ) : enrollment ? (
        <div className="space-y-5">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            کلید زیر را در اپلیکیشن احراز هویت (مانند Google Authenticator یا Authy) ثبت کنید. سپس
            کد ۶ رقمی نمایش‌داده‌شده توسط برنامه را برای تایید وارد کنید.
          </p>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              کلید متنی (Secret)
            </label>
            <div className="flex items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-xs font-mono text-left break-all text-slate-900 dark:text-white"
              >
                {enrollment.secret}
              </code>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => copyText(enrollment.secret, 'secret')}
              >
                <ClipboardDocumentIcon className="h-4 w-4" />
                {copied === 'secret' ? 'کپی شد' : 'کپی'}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              لینک اتصال (otpauth)
            </label>
            <div className="flex items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-[11px] font-mono text-left break-all text-slate-700 dark:text-slate-200 max-h-20 overflow-y-auto"
              >
                {enrollment.otpauth_uri}
              </code>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => copyText(enrollment.otpauth_uri, 'uri')}
              >
                <ClipboardDocumentIcon className="h-4 w-4" />
                {copied === 'uri' ? 'کپی شد' : 'کپی'}
              </Button>
            </div>
          </div>

          {enrollment.recovery_codes.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  کدهای بازیابی (هر کد یکبار مصرف)
                </label>
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() =>
                    copyText(enrollment.recovery_codes.join('\n'), 'recovery')
                  }
                >
                  <KeyIcon className="h-4 w-4" />
                  {copied === 'recovery' ? 'کپی شد' : 'کپی همه'}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {enrollment.recovery_codes.map((item) => (
                  <code
                    key={item}
                    dir="ltr"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-center text-slate-900 dark:text-white"
                  >
                    {item}
                  </code>
                ))}
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                این کدها را در جای امن نگه دارید؛ بعد از بستن این بخش دیگر نمایش داده نمی‌شوند.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 text-center">
              کد ۶ رقمی برنامه احراز هویت برای تایید
            </label>
            <PersianOtpInput value={confirmCode} onChange={setConfirmCode} length={6} />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              isDisabled={confirmMutation.isPending || confirmCode.length !== 6}
              onPress={() => confirmMutation.mutate()}
            >
              {confirmMutation.isPending ? 'در حال تایید...' : 'تایید و فعال‌سازی'}
            </Button>
            <Button
              variant="secondary"
              isDisabled={confirmMutation.isPending}
              onPress={() => {
                setEnrollment(null)
                setConfirmCode('')
                setFeedback(null)
              }}
            >
              انصراف
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            با فعال‌سازی احراز هویت دو مرحله‌ای، امنیت حساب کاربری شما بیشتر می‌شود. برای این کار به
            یک اپلیکیشن احراز هویت روی موبایل نیاز دارید.
          </p>
          <Button
            variant="primary"
            isDisabled={enableMutation.isPending}
            onPress={() => {
              setFeedback(null)
              enableMutation.mutate()
            }}
          >
            {enableMutation.isPending ? 'در حال ساخت کلید...' : 'فعال‌سازی احراز هویت دو مرحله‌ای'}
          </Button>
        </div>
      )}
    </div>
  )
}
