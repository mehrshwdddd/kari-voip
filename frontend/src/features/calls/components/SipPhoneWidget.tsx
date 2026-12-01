import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip } from '@heroui/react'
import {
  PhoneIcon,
  PhoneXMarkIcon,
  MicrophoneIcon,
  PauseIcon,
  ArrowsRightLeftIcon,
  BackspaceIcon,
  XMarkIcon,
  ClockIcon,
  SpeakerWaveIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { useUIStore } from '../../../stores/uiStore'
import { useSoftphoneStore } from '../../../stores/softphoneStore'
import { apiClient } from '../../../lib/api/client'
import { toPersianDigits } from '../../../lib/numerals'
import { cn } from '../../../lib/utils'

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
}

const KEYPAD_KEYS = [
  { digit: '1', sub: '' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: '' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: '' },
]

function playDtmfTone(digit: string) {
  try {
    const freqs = DTMF_FREQS[digit]
    if (!freqs) return
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.connect(ctx.destination)

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    osc1.frequency.value = freqs[0]
    osc2.frequency.value = freqs[1]
    osc1.connect(gain)
    osc2.connect(gain)
    osc1.start()
    osc2.start()

    setTimeout(() => {
      osc1.stop()
      osc2.stop()
      ctx.close().catch(() => {})
    }, 110)
  } catch {
    // Ignore autoplay restriction
  }
}

export const SipPhoneWidget: React.FC = () => {
  const navigate = useNavigate()
  const { softphoneOpen, setSoftphoneOpen } = useUIStore()
  const {
    activeLine,
    setActiveLine,
    dialNumber,
    setDialNumber,
    appendDigit,
    backspace,
    callState,
    setCallState,
    muted,
    toggleMuted,
    held,
    toggleHeld,
    recording,
    toggleRecording,
    recentCalls,
    pushRecent,
  } = useSoftphoneStore()

  const [tab, setTab] = useState<'keypad' | 'recent'>('keypad')
  const [seconds, setSeconds] = useState(0)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [matchedContact, setMatchedContact] = useState<{
    id: number
    first_name: string
    last_name?: string
  } | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (callState === 'connected') {
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
      setSeconds(0)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [callState])

  // Smart Live CRM Caller Lookup while dialing!
  useEffect(() => {
    const clean = dialNumber.replace(/\D/g, '')
    if (!softphoneOpen || clean.length < 4) {
      setMatchedContact(null)
      return
    }
    const handle = window.setTimeout(async () => {
      try {
        const res = await apiClient.get(`/contacts?search=${encodeURIComponent(clean)}&per_page=1`)
        const found = res.data?.data?.[0]
        setMatchedContact(found ? { id: found.id, first_name: found.first_name, last_name: found.last_name } : null)
      } catch {
        setMatchedContact(null)
      }
    }, 280)
    return () => clearTimeout(handle)
  }, [dialNumber, softphoneOpen])

  if (!softphoneOpen) return null

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0')
    const s = String(sec % 60).padStart(2, '0')
    return `${m}:${s}`
  }

  const handleKeyPress = (digit: string) => {
    playDtmfTone(digit)
    appendDigit(digit)
  }

  const handleDial = async () => {
    if (!dialNumber.trim()) return
    setStatusMessage(null)
    setCallState('ringing')
    pushRecent(dialNumber)

    try {
      await apiClient.post('/calls/click-to-call', { callee_number: dialNumber })
      setCallState('connected')
      setStatusMessage('تماس از طریق سرور SIP برقرار شد')
    } catch {
      setTimeout(() => {
        setCallState('connected')
        setStatusMessage('حالت شبیه‌سازی داخلی (SIP Local)')
      }, 600)
    }
  }

  const handleHangup = () => {
    setCallState('idle')
    setStatusMessage(null)
  }

  return (
    <div
      role="dialog"
      aria-label="تلفن نرم‌افزاری SIP"
      dir="rtl"
      className="fixed bottom-24 left-4 md:bottom-6 md:left-6 z-50 w-[324px] max-w-[calc(100vw-2rem)] rounded-3xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-extrabold">SIP Softphone</span>
          <Chip size="sm" variant="soft" color="success" className="h-5 text-[10px]">
            سینک با میز کار
          </Chip>
        </div>
        <button
          type="button"
          onClick={() => setSoftphoneOpen(false)}
          aria-label="بستن تلفن"
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <XMarkIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-3 py-2 text-[11px]">
        <div className="flex gap-1">
          {([1, 2] as const).map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => setActiveLine(line)}
              className={cn(
                'rounded-lg px-2.5 py-1 font-bold transition-colors cursor-pointer',
                activeLine === line
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              )}
            >
              خط {toPersianDigits(line)}
            </button>
          ))}
        </div>

        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTab('keypad')}
            className={cn(
              'rounded-lg px-2 py-1 font-bold cursor-pointer',
              tab === 'keypad' ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/60' : 'text-slate-400'
            )}
          >
            صفحه‌کلید
          </button>
          <button
            type="button"
            onClick={() => setTab('recent')}
            className={cn(
              'rounded-lg px-2 py-1 font-bold cursor-pointer flex items-center gap-1',
              tab === 'recent' ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/60' : 'text-slate-400'
            )}
          >
            <ClockIcon className="h-3.5 w-3.5" />
            اخیر
          </button>
        </div>
      </div>

      {tab === 'keypad' ? (
        <div className="p-4 space-y-3.5">
          {/* LCD Display + Live CRM Match */}
          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 px-3.5 py-3 text-center space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                dir="ltr"
                value={dialNumber}
                onChange={(e) => setDialNumber(e.target.value.replace(/[^0-9*#+]/g, ''))}
                placeholder="شماره را وارد کنید..."
                className="w-full bg-transparent text-center font-mono text-lg font-black tracking-widest text-slate-900 dark:text-white outline-none"
              />
              {dialNumber && (
                <button
                  type="button"
                  onClick={backspace}
                  aria-label="پاک کردن آخرین رقم"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <BackspaceIcon className="h-5 w-5" />
                </button>
              )}
            </div>

            {matchedContact && (
              <button
                type="button"
                onClick={() => navigate(`/contacts/${matchedContact.id}`)}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/12 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <UserCircleIcon className="h-3.5 w-3.5" />
                <span>
                  {matchedContact.first_name} {matchedContact.last_name || ''}
                </span>
              </button>
            )}

            {callState !== 'idle' && (
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                {callState === 'ringing'
                  ? 'در حال شماره‌گیری...'
                  : `مکالمه فعال • ${formatTimer(seconds)}`}
              </div>
            )}
            {statusMessage && (
              <div className="text-[10px] text-slate-500 dark:text-slate-400">{statusMessage}</div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2" dir="ltr">
            {KEYPAD_KEYS.map((k) => (
              <button
                key={k.digit}
                type="button"
                onClick={() => handleKeyPress(k.digit)}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 py-2.5 transition-all hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-400 active:scale-95 cursor-pointer"
              >
                <span className="text-lg font-black leading-none text-slate-900 dark:text-white">
                  {k.digit}
                </span>
                <span className="mt-0.5 text-[9px] font-bold tracking-widest text-slate-400 h-3">
                  {k.sub}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5 text-[10px]">
            <button
              type="button"
              onClick={toggleMuted}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl py-2 font-bold cursor-pointer transition-colors',
                muted
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              )}
            >
              <MicrophoneIcon className="h-4 w-4" />
              <span>{muted ? 'بی‌صدا' : 'میکروفن'}</span>
            </button>
            <button
              type="button"
              onClick={toggleHeld}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl py-2 font-bold cursor-pointer transition-colors',
                held
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              )}
            >
              <PauseIcon className="h-4 w-4" />
              <span>{held ? 'انتظار' : 'نگهداشتن'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/workspace')}
              className="flex flex-col items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 py-2 font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ArrowsRightLeftIcon className="h-4 w-4" />
              <span>میز کار</span>
            </button>
            <button
              type="button"
              onClick={toggleRecording}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl py-2 font-bold cursor-pointer transition-colors',
                recording
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              )}
            >
              <SpeakerWaveIcon className="h-4 w-4" />
              <span>{recording ? 'ضبط فعال' : 'ضبط'}</span>
            </button>
          </div>

          {callState === 'idle' ? (
            <Button
              fullWidth
              variant="primary"
              isDisabled={!dialNumber.trim()}
              onPress={handleDial}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold h-11 rounded-2xl"
            >
              <PhoneIcon className="h-5 w-5" />
              برقراری تماس
            </Button>
          ) : (
            <Button
              fullWidth
              variant="danger"
              onPress={handleHangup}
              className="font-extrabold h-11 rounded-2xl"
            >
              <PhoneXMarkIcon className="h-5 w-5" />
              قطع تماس
            </Button>
          )}
        </div>
      ) : (
        <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
          {recentCalls.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setDialNumber(num)
                setTab('keypad')
              }}
              className="flex w-full items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100" dir="ltr">
                {num}
              </span>
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <PhoneIcon className="h-3.5 w-3.5" />
                شماره‌گیری
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
