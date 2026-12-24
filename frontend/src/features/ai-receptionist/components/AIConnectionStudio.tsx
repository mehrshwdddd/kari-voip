import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import {
  CpuChipIcon,
  CheckCircleIcon,
  BoltIcon,
  ServerStackIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { PersianPasswordInput } from '../../../components/vibefarsi/PersianPasswordInput'
import { cn } from '../../../lib/utils'
import { Select } from '../../../components/ui/Select'

interface AISettingsState {
  provider_preset: string
  api_url: string
  api_key: string
  model: string
  temperature: number
  stt_provider: string
  tts_voice: string
  system_prompt: string
}

const AI_PRESETS = [
  {
    id: 'avalai',
    title: 'AvalAI (سرور ایران — بدون تحریم)',
    url: 'https://api.avalai.ir/v1',
    model: 'gpt-4o-mini',
    badge: 'پیشنهادی ایران',
  },
  {
    id: 'gapgpt',
    title: 'GapGPT (درگاه فارسی)',
    url: 'https://api.gapgpt.app/v1',
    model: 'gpt-4o-mini',
    badge: 'ریالی',
  },
  {
    id: 'openrouter',
    title: 'OpenRouter (دسترسی به همه مدل‌ها)',
    url: 'https://openrouter.ai/api/v1',
    model: 'google/gemini-2.5-flash',
    badge: 'چندمدلی',
  },
  {
    id: 'openai',
    title: 'OpenAI مستقیم',
    url: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    badge: 'بین‌المللی',
  },
  {
    id: 'ollama',
    title: 'Ollama لوکال (۱۰۰٪ آفلاین روی سرور)',
    url: 'http://host.docker.internal:11434/v1',
    model: 'qwen2.5:7b',
    badge: 'بدون اینترنت',
  },
]

export const AIConnectionStudio: React.FC = () => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<AISettingsState>({
    provider_preset: 'avalai',
    api_url: 'https://api.avalai.ir/v1',
    api_key: '',
    model: 'gpt-4o-mini',
    temperature: 0.2,
    stt_provider: 'whisper_compatible',
    tts_voice: 'fa-IR-DilaraNeural',
    system_prompt:
      'شما منشی تلفنی هوشمند، محترمانه و دقیق فارسی در سامانه VoiceReach OS هستید. پاسخ‌ها باید کوتاه، طبیعی و مناسب مکالمه تلفنی (حداکثر ۲ جمله) باشد.',
  })
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const [testReply, setTestReply] = useState<{ reply: string; intent: string } | null>(null)

  const { data } = useQuery<Partial<AISettingsState>>({
    queryKey: ['module-settings', 'ai'],
    queryFn: async () => {
      const res = await apiClient.get('/module-settings/ai')
      return res.data?.data ?? {}
    },
  })

  useEffect(() => {
    if (data && Object.keys(data).length > 0) {
      setForm((prev) => ({ ...prev, ...data }))
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put('/module-settings/ai', { settings: form })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-settings', 'ai'] })
      setSavedMsg('تنظیمات اتصال هوش مصنوعی با موفقیت ذخیره و فعال شد.')
      setTimeout(() => setSavedMsg(null), 3500)
    },
  })

  const testMutation = useMutation({
    mutationFn: async () => {
      await apiClient.put('/module-settings/ai', { settings: form })
      const res = await apiClient.post('/ivr/simulate', {
        caller_number: '09121112233',
        utterance: 'سلام، می‌خواهم برای فردا ساعت ۱۰ صبح یک نوبت مشاوره رزرو کنم.',
      })
      return res.data?.simulation
    },
    onSuccess: (sim) => {
      if (sim) {
        setTestReply({
          reply: sim.ai_reply || sim.spoken_response || 'پاسخ با موفقیت دریافت شد.',
          intent: sim.detected_intent || 'book_appointment',
        })
      }
    },
  })

  return (
    <div className="space-y-6" dir="rtl">
      {/* Architecture Visual Pipeline Banner */}
      <Card className="border border-blue-200/80 dark:border-blue-900/50 bg-gradient-to-l from-blue-50/80 via-white to-emerald-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 rounded-3xl">
        <Card.Content className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
            <CpuChipIcon className="h-5 w-5 text-blue-600" />
            <span>چرخه پردازش زنده مکالمه هوش مصنوعی (Real-Time Voice AI Pipeline)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
            {[
              { step: '۱. Asterisk AudioSocket', desc: 'دریافت استریم صوتی زنده تماس روی پورت 9092' },
              { step: '۲. تبدیل گفتار (STT)', desc: 'تبدیل صدای فارسی مشتری به متن (Whisper / Soniox)' },
              { step: '۳. سپر امنیتی Guardrail', desc: 'فیلتر Prompt Injection طبق استاندارد OWASP LLM01' },
              { step: '۴. هسته LLM + ابزارها', desc: 'تشخیص نیت، ثبت خودکار نوبت، استعلام فاکتور و پاسخ' },
              { step: '۵. سنتز صوت طبیعی (TTS)', desc: 'پخش صدای فارسی طبیعی در خط تلفن با تاخیر زیر ۱ ثانیه' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-800/70 p-3 space-y-1"
              >
                <div className="font-extrabold text-blue-600 dark:text-blue-400">{item.step}</div>
                <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </Card.Content>
      </Card>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* 1-Click Provider Presets */}
      <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl">
        <Card.Content className="p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">
              ۱. انتخاب درگاه هوش مصنوعی (سازگار با استاندارد OpenAI)
            </h2>
            <p className="text-xs text-slate-500">
              می‌توانید از سرویس‌های ایرانی بدون تحریم (AvalAI / GapGPT)، سرویس جهانی OpenRouter یا مدل کاملاً آفلاین Ollama روی سرور خودتان استفاده کنید.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {AI_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    provider_preset: preset.id,
                    api_url: preset.url,
                    model: preset.model,
                  }))
                }
                className={cn(
                  'flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-right transition-all cursor-pointer',
                  form.provider_preset === preset.id
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {preset.title}
                  </span>
                  <Chip size="sm" variant="soft" color="accent">
                    {preset.badge}
                  </Chip>
                </div>
                <span className="text-[11px] text-slate-400" dir="ltr">
                  {preset.url}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                آدرس پایه وب‌سرویس (Base URL)
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.api_url}
                onChange={(e) => setForm((p) => ({ ...p, api_url: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <PersianPasswordInput
              label="کلید دسترسی API Key (برای Ollama خالی بگذارید)"
              value={form.api_key}
              onChange={(v) => setForm((p) => ({ ...p, api_key: v }))}
              placeholder="sk-..."
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام مدل زبانی (Model ID)
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.model}
                onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
                placeholder="gpt-4o-mini / gemini-2.5-flash / qwen2.5:7b"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                گوینده صوتی فارسی (TTS Voice)
              </label>
              <Select
                value={form.tts_voice}
                onChange={(e) => setForm((p) => ({ ...p, tts_voice: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
              >
                <option value="fa-IR-DilaraNeural">دلارا — صدای زن رسمی فارسی (Dilara Neural)</option>
                <option value="fa-IR-FaridNeural">فرید — صدای مرد رسمی فارسی (Farid Neural)</option>
                <option value="openai-alloy">OpenAI Alloy / Nova (چندزبانه طبیعی)</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              شخصیت و دستورالعمل منشی هوشمند (System Prompt)
            </label>
            <textarea
              rows={3}
              value={form.system_prompt}
              onChange={(e) => setForm((p) => ({ ...p, system_prompt: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 text-xs leading-6 text-slate-900 dark:text-white outline-none focus:border-blue-500"
            />
          </div>

          {testReply && (
            <div className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-blue-700 dark:text-blue-300">
                <SparklesIcon className="h-4 w-4" />
                <span>نتیجه تست زنده منشی هوش مصنوعی (نیت تشخیص‌داده‌شده: {testReply.intent})</span>
              </div>
              <p className="text-xs leading-6 text-slate-800 dark:text-slate-200">
                «{testReply.reply}»
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ServerStackIcon className="h-4 w-4 text-emerald-500" />
              در صورت قطع اینترنت، موتور NLP بومی فارسی به صورت خودکار (Fallback) پاسخگو می‌ماند.
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                isDisabled={testMutation.isPending}
                onPress={() => testMutation.mutate()}
              >
                <BoltIcon className="h-4 w-4 text-amber-500" />
                {testMutation.isPending ? 'در حال تست...' : 'ذخیره و تست مکالمه زنده'}
              </Button>
              <Button
                variant="primary"
                isDisabled={saveMutation.isPending}
                onPress={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات AI'}
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card>
    </div>
  )
}
