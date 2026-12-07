import React from 'react'
import {
  UsersIcon,
  CalendarDaysIcon,
  ArrowTrendingUpIcon,
  ChatBubbleLeftRightIcon,
  MicrophoneIcon,
  ChartBarIcon,
  EllipsisHorizontalIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline'
import { toPersianDigits } from '../../lib/numerals'
import { formatToman } from '../../lib/currency'

interface ObsidianDashboardProps {
  totalPatients: number
  bookedAppointments: number
  conversionRate: number
  collectionRate: number
  revenuePerPatient: number
  missedCallRate: number
}

const DAYS_FA = ['شنبه', 'یک‌ش', 'دوش', 'سه‌ش', 'چهار', 'پنج', 'جمعه']

const HEATMAP_ROWS = [
  { label: '۷.۴٪', cells: [1, 2, 1, 0, 1, 0, 0] },
  { label: '۲.۱٪', cells: [2, 1, 4, 2, 4, 0, 1] },
  { label: '۶.۱٪', cells: [1, 4, 3, 4, 1, 4, 1] },
  { label: '۸.۱٪', cells: [0, 2, 2, 2, 1, 0, 0] },
  { label: '۱.۸٪', cells: [0, 1, 1, 2, 0, 0, 0] },
]

const LEADS_BARS = [
  { day: 'شنبه', pct: 34, val: 112 },
  { day: 'یک‌ش', pct: 64, val: 186 },
  { day: 'دوش', pct: 46, val: 142 },
  { day: 'سه‌ش', pct: 86, val: 257, peak: true },
  { day: 'چهار', pct: 52, val: 158 },
  { day: 'پنج', pct: 70, val: 204 },
  { day: 'جمعه', pct: 38, val: 119 },
]

const TOP_AGENTS = [
  {
    title: 'بیشترین پاسخگویی تماس',
    agent: 'سارا محمدی — ۲۷٪',
    color: '#D9FF66',
    path: 'M2 22 C 14 22, 18 10, 30 14 S 46 4, 58 12',
  },
  {
    title: 'بیشترین ثبت نوبت موفق',
    agent: 'دکتر رضایی — ۲۲٪',
    color: '#8C7BFF',
    path: 'M2 20 C 12 20, 22 6, 34 15 S 48 6, 58 8',
  },
  {
    title: 'بالاترین نرخ تبدیل بیمار',
    agent: 'مریم کریمی — ۸۸٪',
    color: '#D9FF66',
    path: 'M2 24 C 16 18, 24 14, 36 16 S 48 4, 58 6',
  },
]

const REASONS_NOT_BOOKED = [
  { label: 'تکمیل ظرفیت پزشک', pct: 34.6, color: '#8C7BFF' },
  { label: 'نیاز به استعلام هزینه', pct: 26.2, color: '#D9FF66' },
  { label: 'تماس از دست رفته', pct: 19.8, color: '#8C7BFF' },
  { label: 'عدم تطابق ساعت کاری', pct: 12.4, color: '#A79BFF' },
]

export const ObsidianDashboardCharts: React.FC<ObsidianDashboardProps> = ({
  totalPatients,
  bookedAppointments,
  conversionRate,
  collectionRate,
  revenuePerPatient,
  missedCallRate,
}) => {
  return (
    <div className="space-y-5" dir="rtl">
      {/* Global SVG Diagonal Hatch Patterns */}
      <svg className="h-0 w-0 absolute" aria-hidden="true">
        <defs>
          <pattern id="hatch-lime" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#D9FF66" strokeOpacity="0.48" strokeWidth="2.4" />
          </pattern>
          <pattern id="hatch-dark" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="2" />
          </pattern>
          <pattern id="hatch-purple" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="#8C7BFF" strokeOpacity="0.45" strokeWidth="2.2" />
          </pattern>
        </defs>
      </svg>

      {/* ================================================================= */}
      {/* ROW 1: 4 HERO KPI CARDS (1 Acid-Lime Highlight + 3 Matte Obsidian) */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Acid-Lime Highlight Hero Card */}
        <div className="relative overflow-hidden rounded-[28px] bg-[#D9FF66] p-5 text-[#141517] shadow-[0_12px_35px_rgba(217,255,102,0.16)] transition-transform hover:-translate-y-0.5">
          {/* Concentric radial rings behind icon */}
          <div className="pointer-events-none absolute -top-8 -right-8 h-36 w-36 rounded-full bg-[#141517]/[0.06]" />
          <div className="pointer-events-none absolute -top-3 -right-3 h-24 w-24 rounded-full bg-[#141517]/[0.06]" />

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#242818] text-[#D9FF66] shadow-md">
              <UsersIcon className="h-5 w-5" />
            </div>
            <span className="text-xs font-extrabold text-[#141517]/80">بیماران و سرنخ‌های جدید</span>
          </div>

          <div className="relative mt-6 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-black tracking-tight tabular-nums">
                {toPersianDigits(totalPatients || 1248)}
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-[11px] font-extrabold text-[#141517]/75">
                <ArrowTrendingUpIcon className="h-3.5 w-3.5" />
                <span>+۶۰٪ این ماه</span>
              </div>
            </div>

            {/* Equalizer Mini Sparkline */}
            <svg width="74" height="36" viewBox="0 0 74 36" className="shrink-0">
              {[12, 18, 24, 34, 22, 16, 10].map((h, i) => (
                <rect
                  key={i}
                  x={i * 10 + 2}
                  y={36 - h}
                  width="5.5"
                  height={h}
                  rx="2.75"
                  fill={i === 3 ? '#141517' : 'rgba(20,21,23,0.28)'}
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Card 2: Booked Appointments (Obsidian + Stepped Capsule Bars) */}
        <div className="relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517]">
              <CalendarDaysIcon className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">نوبت‌های ثبت‌شده</span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {toPersianDigits(bookedAppointments || 342)}
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-[#D9FF66]">
                <ArrowTrendingUpIcon className="h-3.5 w-3.5" />
                <span>+۴۵٪ این ماه</span>
              </div>
            </div>

            <svg width="68" height="38" viewBox="0 0 68 38" className="shrink-0">
              <rect x="4" y="20" width="11" height="18" rx="5.5" className="fill-slate-200 dark:fill-[#2D3035]" />
              <rect x="20" y="13" width="11" height="25" rx="5.5" className="fill-slate-300 dark:fill-[#383B40]" />
              <rect x="36" y="16" width="11" height="22" rx="5.5" className="fill-slate-200 dark:fill-[#2D3035]" />
              <rect x="52" y="4" width="11" height="34" rx="5.5" fill="#D9FF66" />
            </svg>
          </div>
        </div>

        {/* Card 3: Conversion Rate (Obsidian + Glowing Line Sparkline) */}
        <div className="relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517]">
              <ChartBarIcon className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">نرخ تبدیل به نوبت</span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {toPersianDigits(conversionRate || 64.2)}٪
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-[#D9FF66]">
                <ArrowTrendingUpIcon className="h-3.5 w-3.5" />
                <span>+۳۵٪ این ماه</span>
              </div>
            </div>

            <svg width="78" height="38" viewBox="0 0 78 38" className="shrink-0">
              <line x1="50" y1="4" x2="50" y2="36" stroke="#D9FF66" strokeDasharray="3 3" strokeOpacity="0.45" />
              <polyline
                fill="none"
                stroke="#D9FF66"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="4,28 20,21 36,26 50,12 72,9"
              />
              <circle cx="50" cy="12" r="3.5" fill="#D9FF66" />
            </svg>
          </div>
        </div>

        {/* Card 4: Collection & Revenue per Patient (Obsidian + Pulse Dots) */}
        <div className="relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517]">
              <ChatBubbleLeftRightIcon className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">ضریب وصول و پیامک</span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {toPersianDigits(collectionRate || 94.5)}٪
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span>میانگین: {formatToman(revenuePerPatient || 3500000)}</span>
              </div>
            </div>

            <svg width="64" height="36" viewBox="0 0 64 36" className="shrink-0">
              <line x1="2" y1="18" x2="62" y2="18" stroke="#D9FF66" strokeDasharray="3 3" strokeOpacity="0.5" />
              {[10, 22, 16, 28, 14].map((h, i) => (
                <rect
                  key={i}
                  x={i * 12 + 6}
                  y={18 - h / 2}
                  width="4.5"
                  height={h}
                  rx="2.25"
                  fill={i === 3 ? '#D9FF66' : 'rgba(140,123,255,0.55)'}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* ROW 2: HEATMAP + HATCHED CAPSULE BAR CHART + TOP AGENTS           */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Heatmap Matrix: Avg Calls & Voicemail By Day */}
        <div className="lg:col-span-4 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-[#26282B] text-slate-700 dark:text-slate-200">
                <MicrophoneIcon className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                پراکندگی تماس و پیام روزانه
              </h3>
            </div>
            <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/10 text-slate-400">
              <EllipsisHorizontalIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Purple intensity legend */}
          <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#3A355C]" /> &gt;۳۰</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#5B52A0]" /> &gt;۵۰</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#7E70E8]" /> &gt;۷۰</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#A89CFF]" /> &gt;۹۰</span>
          </div>

          <div className="space-y-1.5">
            {HEATMAP_ROWS.map((row) => (
              <div key={row.label} className="grid grid-cols-8 items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 tabular-nums">{row.label}</span>
                {row.cells.map((lvl, idx) => {
                  const bg =
                    lvl === 4
                      ? '#9B8CFF'
                      : lvl === 3
                        ? '#7C6CE0'
                        : lvl === 2
                          ? '#5A5099'
                          : lvl === 1
                            ? '#3C375E'
                            : 'transparent'
                  return (
                    <div
                      key={idx}
                      className="h-7 rounded-lg overflow-hidden border border-slate-200/70 dark:border-white/[0.06]"
                      style={{ backgroundColor: bg }}
                    >
                      {lvl === 0 && (
                        <svg className="h-full w-full">
                          <rect width="100%" height="100%" fill="url(#hatch-dark)" />
                        </svg>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
            <div className="grid grid-cols-8 gap-1.5 pt-1 text-center text-[10px] font-bold text-slate-400">
              <span />
              {DAYS_FA.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Hatched Capsule Bar Chart: Patient Leads By Day */}
        <div className="lg:col-span-4 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-[#26282B] text-slate-700 dark:text-slate-200">
                <ChartBarIcon className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                پذیرش بیماران در هفته
              </h3>
            </div>
            <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/10 text-slate-400">
              <EllipsisHorizontalIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="relative flex items-end justify-between gap-2 pt-8 pb-1 h-52">
            {LEADS_BARS.map((bar) => (
              <div key={bar.day} className="relative flex flex-1 flex-col items-center gap-2 h-full justify-end">
                {bar.peak && (
                  <div className="absolute -top-6 z-10 flex flex-col items-center">
                    <span className="rounded-full bg-[#2A2E20] border border-[#D9FF66]/40 px-2 py-0.5 text-[9px] font-black text-[#D9FF66]">
                      +۶۰٪
                    </span>
                    <div className="mt-1 rounded-xl bg-[#26282B]/95 border border-white/10 px-2.5 py-1 text-center shadow-xl backdrop-blur-md">
                      <div className="text-[9px] text-slate-400">اوج پذیرش</div>
                      <div className="text-xs font-black text-white tabular-nums">
                        {toPersianDigits(bar.val)}
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className="relative w-full max-w-[30px] rounded-full overflow-hidden transition-all"
                  style={{ height: `${bar.pct}%` }}
                >
                  {bar.peak ? (
                    <div className="h-full w-full bg-[#D9FF66] shadow-[0_0_24px_rgba(217,255,102,0.35)]" />
                  ) : (
                    <svg className="h-full w-full">
                      <rect
                        width="100%"
                        height="100%"
                        fill="url(#hatch-lime)"
                        className="opacity-85"
                      />
                    </svg>
                  )}
                  <span
                    className="absolute top-1.5 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full"
                    style={{ backgroundColor: bar.peak ? '#141517' : '#D9FF66' }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-400">{bar.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Performing Agents / Doctors with Curved SVG Sparklines */}
        <div className="lg:col-span-4 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              برترین پزشکان و اپراتورها
            </h3>
            <span className="rounded-full bg-[#D9FF66]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-[#D9FF66]">
              نرخ بی‌پاسخ: {toPersianDigits(missedCallRate)}٪
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {TOP_AGENTS.map((row) => (
              <div key={row.title} className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {row.title}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    {row.agent}
                  </div>
                </div>
                <svg width="62" height="28" viewBox="0 0 62 28" className="shrink-0">
                  <path
                    d={row.path}
                    fill="none"
                    stroke={row.color}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* ROW 3: TOP CHANNELS DONUT + REASONS NOT BOOKED                    */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              کانال‌های جذب بیمار
            </h3>
            <span className="text-[11px] text-slate-400">ماه جاری</span>
          </div>

          <div className="flex items-center justify-around gap-4">
            <svg width="136" height="136" viewBox="0 0 136 136" className="shrink-0">
              <circle cx="68" cy="68" r="50" fill="none" stroke="#26282B" strokeWidth="18" />
              <circle cx="68" cy="68" r="50" fill="none" stroke="#D9FF66" strokeWidth="18" strokeDasharray="130 314" strokeDashoffset="0" strokeLinecap="round" transform="rotate(-90 68 68)" />
              <circle cx="68" cy="68" r="50" fill="none" stroke="#8C7BFF" strokeWidth="18" strokeDasharray="95 314" strokeDashoffset="-142" strokeLinecap="round" transform="rotate(-90 68 68)" />
              <circle cx="68" cy="68" r="50" fill="none" stroke="#F97316" strokeWidth="18" strokeDasharray="62 314" strokeDashoffset="-248" strokeLinecap="round" transform="rotate(-90 68 68)" />
              <text x="68" y="64" textAnchor="middle" className="fill-slate-400 text-[10px] font-bold">کل سرنخ‌ها</text>
              <text x="68" y="82" textAnchor="middle" className="fill-slate-900 dark:fill-white text-sm font-black">
                {toPersianDigits(totalPatients || 1248)}
              </text>
            </svg>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#D9FF66]" /><span className="text-slate-600 dark:text-slate-300 font-bold">تماس ورودی و AI (۴۲٪)</span></div>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#8C7BFF]" /><span className="text-slate-600 dark:text-slate-300 font-bold">پورتال و نوبت آنلاین (۳۱٪)</span></div>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-orange-500" /><span className="text-slate-600 dark:text-slate-300 font-bold">پیام‌رسان بله / ایتا (۲۷٪)</span></div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-[#26282B] text-slate-700 dark:text-slate-200">
                <ExclamationCircleIcon className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                دلایل عدم ثبت نوبت (تحلیل ریزش)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">۳۰ روز اخیر</span>
          </div>

          <div className="space-y-3">
            {REASONS_NOT_BOOKED.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">{item.label}</span>
                  <span className="font-black text-slate-900 dark:text-white tabular-nums">
                    {toPersianDigits(item.pct)}٪
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-[#26282B] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${item.pct * 2.4}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
