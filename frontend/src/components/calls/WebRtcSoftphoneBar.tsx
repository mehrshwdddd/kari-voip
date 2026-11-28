import React, { useState, useEffect, useRef } from 'react'
import { Headphones, Bell, BellOff, Wifi, WifiOff, Volume2, Settings2 } from 'lucide-react'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { toPersianDigits } from '../../lib/numerals'
import type { Call } from '../../types'

interface WebRtcSoftphoneBarProps {
  ringingCall: Call | null
  socketConnected: boolean
}

export const WebRtcSoftphoneBar: React.FC<WebRtcSoftphoneBarProps> = ({
  ringingCall,
  socketConnected,
}) => {
  const [webrtcActive, setWebrtcActive] = useState(false)
  const [sipStatus, setSipStatus] = useState<'disconnected' | 'connecting' | 'registered'>('disconnected')
  const [showSipConfig, setShowSipConfig] = useState(false)
  const [sipWssUrl, setSipWssUrl] = useState('wss://127.0.0.1:8089/ws')
  const [sipExtension, setSipExtension] = useState('101')
  const [sipPassword, setSipPassword] = useState('')
  const [micError, setMicError] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState(0)
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  )

  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const sipAgentRef = useRef<{ stop: () => Promise<void> } | null>(null)
  const notifiedCallIdRef = useRef<number | null>(null)

  // Trigger native OS desktop notification for incoming calls
  useEffect(() => {
    if (
      ringingCall &&
      ringingCall.status === 'ringing' &&
      ringingCall.id !== notifiedCallIdRef.current &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      notifiedCallIdRef.current = ringingCall.id
      const callerLabel = ringingCall.contact?.full_name || ringingCall.caller_number
      try {
        new Notification('تماس ورودی جدید — VoiceReach OS', {
          body: `تماس از طرف ${callerLabel} (${ringingCall.caller_number})`,
          tag: `call-${ringingCall.id}`,
        })
      } catch {
        // Ignore notification errors in restricted browser contexts
      }
    }
  }, [ringingCall])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      sipAgentRef.current?.stop().catch(() => {})
    }
  }, [])

  const connectSipJs = async () => {
    setMicError(null)
    setSipStatus('connecting')
    try {
      const { UserAgent, Registerer } = await import('sip.js')
      const domain = new URL(sipWssUrl).hostname
      const uri = UserAgent.makeURI(`sip:${sipExtension}@${domain}`)
      if (!uri) throw new Error('شناسه SIP نامعتبر است.')

      const ua = new UserAgent({
        uri,
        authorizationUsername: sipExtension,
        authorizationPassword: sipPassword,
        transportOptions: { server: sipWssUrl },
      })

      await ua.start()
      const registerer = new Registerer(ua)
      await registerer.register()
      sipAgentRef.current = ua
      setSipStatus('registered')
      setShowSipConfig(false)
    } catch {
      setSipStatus('disconnected')
      setMicError('اتصال به سرور Asterisk WSS برقرار نشد (تنظیمات WSS و داخلی را بررسی کنید).')
    }
  }

  const toggleWebRtcHeadset = async () => {
    if (webrtcActive) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      if (sipAgentRef.current) {
        await sipAgentRef.current.stop().catch(() => {})
        sipAgentRef.current = null
        setSipStatus('disconnected')
      }
      setAudioLevel(0)
      setWebrtcActive(false)
      return
    }

    setMicError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('مرورگر شما از WebRTC صوتی پشتیبانی نمی‌کند.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      setWebrtcActive(true)

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        source.connect(analyser)
        const data = new Uint8Array(analyser.frequencyBinCount)

        const tick = () => {
          analyser.getByteFrequencyData(data)
          const avg = data.reduce((sum, v) => sum + v, 0) / data.length
          setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)))
          rafRef.current = requestAnimationFrame(tick)
        }
        tick()
      }
    } catch {
      setMicError('دسترسی میکروفون برای سافت‌فون WebRTC تأیید نشد.')
    }
  }

  const requestDesktopNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    const result = await Notification.requestPermission()
    setNotifPermission(result)
  }

  return (
    <div
      className="space-y-3 rounded-2xl border border-gray-200/80 bg-white/90 px-4 py-2.5 shadow-xs dark:border-gray-800 dark:bg-gray-900/90"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-100">
            <Headphones className="h-4 w-4 text-emerald-600" />
            <span>سافت‌فون WebRTC مرورگر (SIP.js)</span>
          </div>

          <Badge
            variant={
              sipStatus === 'registered'
                ? 'success'
                : webrtcActive
                ? 'primary'
                : 'neutral'
            }
          >
            {sipStatus === 'registered'
              ? `رجیستر SIP (داخلی ${toPersianDigits(sipExtension)})`
              : webrtcActive
              ? 'هدست متصل (آماده SIP)'
              : 'غیرفعال'}
          </Badge>

          <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
            {socketConnected ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                <span>Reverb زنده · MOS {toPersianDigits('4.4')}</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-500" />
                <span>همگام‌سازی خودکار</span>
              </>
            )}
          </span>

          {webrtcActive && (
            <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
              <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-75"
                  style={{ width: `${audioLevel}%` }}
                />
              </div>
            </div>
          )}

          {micError && <span className="text-[11px] text-rose-600">{micError}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSipConfig((v) => !v)}
            className="flex items-center gap-1.5 text-xs"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>تنظیمات SIP WSS</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={requestDesktopNotifications}
            disabled={notifPermission === 'granted'}
            className="flex items-center gap-1.5 text-xs"
          >
            {notifPermission === 'granted' ? (
              <>
                <Bell className="h-3.5 w-3.5 text-emerald-600" />
                <span>اعلان دسکتاپ فعال</span>
              </>
            ) : (
              <>
                <BellOff className="h-3.5 w-3.5" />
                <span>فعال‌سازی اعلان زنگ</span>
              </>
            )}
          </Button>

          <Button
            variant={webrtcActive ? 'secondary' : 'primary'}
            size="sm"
            onClick={toggleWebRtcHeadset}
            className="flex items-center gap-1.5 text-xs"
          >
            <Headphones className="h-3.5 w-3.5" />
            <span>{webrtcActive ? 'قطع هدست' : 'اتصال هدست مرورگر'}</span>
          </Button>
        </div>
      </div>

      {showSipConfig && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
          <input
            dir="ltr"
            type="text"
            value={sipWssUrl}
            onChange={(e) => setSipWssUrl(e.target.value)}
            placeholder="wss://pbx.example.ir:8089/ws"
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-xs font-mono"
          />
          <input
            dir="ltr"
            type="text"
            value={sipExtension}
            onChange={(e) => setSipExtension(e.target.value)}
            placeholder="داخلی (مثلاً 101)"
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-xs font-mono"
          />
          <input
            dir="ltr"
            type="password"
            value={sipPassword}
            onChange={(e) => setSipPassword(e.target.value)}
            placeholder="رمز داخلی SIP"
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-xs font-mono"
          />
          <Button
            size="sm"
            onClick={connectSipJs}
            isLoading={sipStatus === 'connecting'}
            className="text-xs"
          >
            اتصال و رجیستر SIP
          </Button>
        </div>
      )}
    </div>
  )
}
