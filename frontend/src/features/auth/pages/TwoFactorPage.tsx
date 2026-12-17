import React, { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { ShieldCheckIcon, ArrowRightIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { useAuthStore } from '../../../stores/authStore'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { PersianOtpInput } from '../../../components/vibefarsi/PersianOtpInput'
import { fa } from '../../../i18n/fa'

interface TwoFactorLocationState {
  token?: string
}

export const TwoFactorPage: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const token = (location.state as TwoFactorLocationState | null)?.token ?? ''

  const [mode, setMode] = useState<'totp' | 'recovery'>('totp')
  const [code, setCode] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    const finalCode = mode === 'totp' ? code : recoveryCode.trim()
    if (!finalCode) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await apiClient.post('/auth/2fa/verify', {
        two_factor_token: token,
        code: finalCode,
      })
      setAuth(response.data.user, response.data.token)
      navigate('/dashboard')
    } catch (err: any) {
      setError(
        err.response?.data?.errors?.code?.[0] ||
          err.response?.data?.message ||
          fa.auth.invalidOtp
      )
      setCode('')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-950 dark:to-slate-900"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-7 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg mb-3">
            <ShieldCheckIcon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            {fa.auth.twoFactorTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {fa.auth.twoFactorDesc}
          </p>
        </div>

        {!token ? (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-400 text-right leading-relaxed">
              نشست تایید دو مرحله‌ای معتبر نیست یا منقضی شده است. لطفاً دوباره وارد شوید.
            </div>
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 w-full min-h-[48px] rounded-full bg-[#8C7BFF] text-white text-sm font-bold hover:bg-[#7A68F5] transition-colors"
            >
              <ArrowRightIcon className="h-4 w-4" />
              بازگشت به صفحه ورود
            </Link>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-400 text-right leading-relaxed">
                {error}
              </div>
            )}

            {mode === 'totp' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 text-center">
                  کد ۶ رقمی اپلیکیشن احراز هویت
                </label>
                <PersianOtpInput value={code} onChange={setCode} length={6} />
              </div>
            ) : (
              <Input
                label="کد بازیابی (Recovery Code)"
                dir="ltr"
                placeholder="کد بازیابی را وارد کنید"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                autoFocus
              />
            )}

            <Button
              type="submit"
              isLoading={isLoading}
              disabled={mode === 'totp' ? code.length !== 6 : !recoveryCode.trim()}
              className="w-full mt-2"
              size="lg"
            >
              {fa.auth.verify2fa}
            </Button>

            <button
              type="button"
              onClick={() => {
                setMode(mode === 'totp' ? 'recovery' : 'totp')
                setError(null)
                setCode('')
                setRecoveryCode('')
              }}
              className="w-full text-center text-xs text-blue-600 dark:text-blue-400 hover:underline pt-1 cursor-pointer"
            >
              {mode === 'totp'
                ? 'ورود با کد بازیابی (در صورت نداشتن دسترسی به برنامه)'
                : 'بازگشت به ورود با کد ۶ رقمی'}
            </button>

            <Link
              to="/login"
              className="w-full text-center text-xs text-slate-400 hover:text-slate-600 pt-2 flex items-center justify-center gap-1"
            >
              <ArrowRightIcon className="h-3.5 w-3.5" />
              بازگشت به صفحه ورود
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}
