import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PhoneIcon,
  EnvelopeIcon,
  ArrowLeftIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { useAuthStore } from '../../../stores/authStore'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { PersianOtpInput } from '../../../components/vibefarsi/PersianOtpInput'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { PersianPasswordInput } from '../../../components/vibefarsi/PersianPasswordInput'
import { fa } from '../../../i18n/fa'

export const LoginPage: React.FC = () => {
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [emailOrPhone, setEmailOrPhone] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [otpMessage, setOtpMessage] = useState<string | null>(null)
  const [devOtp, setDevOtp] = useState<string | null>(null)

  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const response = await apiClient.post('/auth/login', {
        email: emailOrPhone,
        password,
      })

      if (response.data.requires_2fa) {
        navigate('/2fa', { state: { token: response.data.two_factor_token } })
        return
      }

      setAuth(response.data.user, response.data.token)
      navigate('/dashboard')
    } catch (err: any) {
      setError(
        err.response?.data?.errors?.email?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const response = await apiClient.post('/auth/login/otp/request', { phone })
      setOtpSent(true)
      setOtpMessage(response.data.message)
      setDevOtp(response.data.debug_otp ? String(response.data.debug_otp) : null)
    } catch (err: any) {
      setDevOtp(null)
      setError(
        err.response?.data?.errors?.phone?.[0] ||
          err.response?.data?.message ||
          fa.common.error
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const response = await apiClient.post('/auth/login/otp/verify', {
        phone,
        code: otpCode,
      })
      setAuth(response.data.user, response.data.token)
      navigate('/dashboard')
    } catch (err: any) {
      setError(
        err.response?.data?.errors?.code?.[0] ||
          err.response?.data?.message ||
          fa.auth.invalidOtp
      )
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
            <PhoneIcon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            {fa.appName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {fa.auth.welcomeBack}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('password')
              setError(null)
            }}
            className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              mode === 'password'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {fa.auth.tabPassword}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('otp')
              setError(null)
            }}
            className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              mode === 'otp'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {fa.auth.tabOtp}
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-400 text-right leading-relaxed">
            {error}
          </div>
        )}

        {otpMessage && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-400 text-right leading-relaxed">
            {otpMessage}
          </div>
        )}

        {mode === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <Input
              label={fa.auth.emailOrPhone}
              type="text"
              dir="ltr"
              placeholder={fa.auth.emailOrPhonePlaceholder}
              value={emailOrPhone}
              onChange={(e) => setEmailOrPhone(e.target.value)}
              required
              leadingIcon={<EnvelopeIcon className="h-4 w-4" />}
            />

            <PersianPasswordInput
              label={fa.auth.password}
              placeholder={fa.auth.passwordPlaceholder}
              value={password}
              onChange={setPassword}
              required
            />

            <Button type="submit" isLoading={isLoading} className="w-full mt-2" size="lg">
              {fa.auth.loginButton}
            </Button>

            <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-[11px] text-slate-500 text-right leading-relaxed border border-slate-100 dark:border-slate-800">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                اطلاعات ورود پیش‌فرض:
              </span>
              <br />
              ایمیل: <span className="text-blue-600 font-bold">admin@voicereach.local</span>
              <br />
              رمز عبور: <span className="text-blue-600 font-bold">password</span>
            </div>
          </form>
        ) : (
          <div>
            {!otpSent ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <IranianIdentityInput
                  kind="mobile"
                  label={fa.auth.phone}
                  value={phone}
                  onChange={setPhone}
                  required
                />
                <Button type="submit" isLoading={isLoading} className="w-full mt-2" size="lg">
                  {fa.auth.requestOtp}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {devOtp && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-right">
                    <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      کد ورود آزمایشی (حالت توسعه)
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-lg font-black tracking-[0.3em] text-amber-800 dark:text-amber-300"
                      >
                        {devOtp}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtpCode(devOtp)}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        درج کد
                      </button>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 text-center">
                    {fa.auth.otpCode}
                  </label>
                  <PersianOtpInput value={otpCode} onChange={setOtpCode} length={5} />
                </div>
                <Button type="submit" isLoading={isLoading} className="w-full mt-2" size="lg">
                  {fa.auth.verify2fa}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false)
                    setDevOtp(null)
                    setOtpCode('')
                  }}
                  className="w-full text-center text-xs text-slate-400 hover:text-slate-600 pt-2 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5" />
                  <span>تغییر شماره موبایل</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
