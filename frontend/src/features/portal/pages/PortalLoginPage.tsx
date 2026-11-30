import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card } from '@heroui/react'
import { PhoneIcon, ShieldCheckIcon, ArrowRightIcon } from '@heroicons/react/24/outline'
import { apiClient as api } from '../../../lib/api/client'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { PersianOtpInput } from '../../../components/vibefarsi/PersianOtpInput'

export const PortalLoginPage: React.FC = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [debugOtp, setDebugOtp] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRequestOtp = async () => {
    setError(null)
    setLoading(true)
    try {
      const res = await api.post('/portal/otp/request', { phone })
      if (res.data?.debug_otp) {
        setDebugOtp(String(res.data.debug_otp))
      }
      setStep('otp')
    } catch (err: any) {
      setError(err?.response?.data?.message || 'شماره موبایل یافت نشد یا خطایی رخ داد.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const finalCode = codeToVerify ?? otp
    if (finalCode.length !== 6) return
    setError(null)
    setLoading(true)
    try {
      const res = await api.post('/portal/otp/verify', { phone, code: finalCode })
      localStorage.setItem('voicereach_portal_token', res.data.token)
      localStorage.setItem('voicereach_portal_contact', JSON.stringify(res.data.contact))
      navigate('/portal/dashboard')
    } catch (err: any) {
      setError(err?.response?.data?.message || 'کد تأیید نامعتبر است.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-[100dvh] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-4"
      dir="rtl"
    >
      <Card className="w-full max-w-md border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
        <Card.Content className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/25">
              <PhoneIcon className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">
              پورتال هوشمند مشتریان
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              مشاهده نوبت‌ها، دریافت فاکتورها و ثبت درخواست تماس مجدد بدون نیاز به رمز عبور
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {step === 'phone' ? (
            <div className="space-y-4">
              <IranianIdentityInput
                kind="mobile"
                label="شماره موبایل ثبت‌شده در سیستم"
                value={phone}
                onChange={setPhone}
              />
              <Button
                fullWidth
                variant="primary"
                isDisabled={loading || phone.replace(/\D/g, '').length < 11}
                onPress={handleRequestOtp}
              >
                {loading ? 'در حال ارسال کد...' : 'دریافت کد ورود یکبارمصرف (OTP)'}
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  کد ۶ رقمی ارسال‌شده به <span className="font-mono font-bold">{phone}</span> را وارد کنید:
                </p>
                {debugOtp && (
                  <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    کد آزمایشی (محیط توسعه): {debugOtp}
                  </p>
                )}
              </div>

              <PersianOtpInput
                length={6}
                value={otp}
                onChange={(val) => {
                  setOtp(val)
                  if (val.length === 6) handleVerifyOtp(val)
                }}
              />

              <div className="flex gap-2">
                <Button
                  fullWidth
                  variant="primary"
                  isDisabled={loading || otp.length !== 6}
                  onPress={() => handleVerifyOtp()}
                >
                  {loading ? 'در حال بررسی...' : 'ورود به پورتال'}
                </Button>
                <Button variant="secondary" onPress={() => setStep('phone')}>
                  ویرایش شماره
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="flex items-center gap-1 text-slate-400">
              <ShieldCheckIcon className="h-4 w-4 text-emerald-500" />
              ورود امن با کد یکبارمصرف
            </span>
            <Link
              to="/"
              className="flex items-center gap-1 font-bold text-blue-600 hover:underline"
            >
              <span>صفحه اصلی</span>
              <ArrowRightIcon className="h-3.5 w-3.5 rotate-180" />
            </Link>
          </div>
        </Card.Content>
      </Card>
    </div>
  )
}
