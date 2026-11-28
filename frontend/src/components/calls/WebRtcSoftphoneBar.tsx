import React, { useState, useEffect, useRef } from 'react'
import { Headphones, Bell, BellOff, Wifi, WifiOff, Volume2 } from 'lucide-react'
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
  const [micError, setMicError] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState(0)
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  )

  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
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

  // Clean up WebAudio stream on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const toggleWebRtcHeadset = async () => {
    if (webrtcActive) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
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

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white/90 px-4 py-2.5 shadow-xs dark:border-gray-800 dark:bg-gray-900/90"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-100">
          <Headphones className="h-4 w-4 text-emerald-600" />
          <span>سافت‌فون WebRTC مرورگر</span>
        </div>

        <Badge variant={webrtcActive ? 'success' : 'neutral'}>
          {webrtcActive ? 'هدست متصل (WSS آماده)' : 'غیرفعال'}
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
              <span>حالت همگام‌سازی خودکار</span>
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

      <div className="flex items-center gap-2">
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
          <span>{webrtcActive ? 'قطع هدست WebRTC' : 'اتصال هدست مرورگر'}</span>
        </Button>
      </div>
    </div>
  )
}
