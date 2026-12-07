import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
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
import { cn } from '../../lib/utils'

interface ObsidianDashboardProps {
  totalPatients: number
  bookedAppointments: number
  conversionRate: number
  collectionRate: number
  revenuePerPatient: number
  missedCallRate: number
}

const DAYS_FA = ['شنبه', 'یک‌ش', 'دوش', 'سه‌ش', 'چهار', 'پنج', 'جمعه']
const DAYS_FULL_FA = ['شنبه', 'یک‌شنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه']

const HEATMAP_ROWS = [
  { label: '۷.۴٪', slot: '۰۸:۰۰ تا ۱۰:۰۰', cells: [1, 2, 1, 0, 1, 0, 0] },
  { label: '۲.۱٪', slot: '۱۰:۰۰ تا ۱۲:۰۰', cells: [2, 1, 4, 2, 4, 0, 1] },
  { label: '۶.۱٪', slot: '۱۲:۰۰ تا ۱۵:۰۰', cells: [1, 4, 3, 4, 1, 4, 1] },
  { label: '۸.۱٪', slot: '۱۵:۰۰ تا ۱۸:۰۰', cells: [0, 2, 2, 2, 1, 0, 0] },
  { label: '۱.۸٪', slot: '۱۸:۰۰ تا ۲۱:۰۰', cells: [0, 1, 1, 2, 0, 0, 0] },
]

const HEATMAP_LEVEL_CALLS = [14, 340, 560, 745, 960]

const LEADS_BARS = [
  { day: 'شنبه', fullDay: 'شنبه', pct: 34, val: 112, delta: '+۱۸٪' },
  { day: 'یک‌ش', fullDay: 'یک‌شنبه', pct: 64, val: 186, delta: '+۳۴٪' },
  { day: 'دوش', fullDay: 'دوشنبه', pct: 46, val: 142, delta: '+۲۲٪' },
  { day: 'سه‌ش', fullDay: 'سه‌شنبه', pct: 86, val: 257, delta: '+۶۰٪' },
  { day: 'چهار', fullDay: 'چهارشنبه', pct: 52, val: 158, delta: '+۲۹٪' },
  { day: 'پنج', fullDay: 'پنج‌شنبه', pct: 70, val: 204, delta: '+۴۱٪' },
  { day: 'جمعه', fullDay: 'جمعه', pct: 38, val: 119, delta: '+۱۵٪' },
]

const TOP_AGENTS = [
  {
    title: 'بیشترین پاسخگویی تماس',
    agent: 'سارا محمدی',
    metric: '۲۷٪',
    detail: '۱۲۴ تماس پاسخ‌داده‌شده',
    color: '#D9FF66',
    path: 'M2 18 C 12 18, 16 14, 24 14 C 32 14, 38 6, 48 8 C 56 10, 62 4, 70 4',
  },
  {
    title: 'بیشترین ثبت نوبت موفق',
    agent: 'دکتر رضایی',
    metric: '۲۲٪',
    detail: '۸۶ نوبت تاییدشده',
    color: '#8C7BFF',
    path: 'M2 16 C 14 14, 18 18, 28 12 C 38 6, 44 12, 54 6 C 62 2, 66 5, 70 3',
  },
  {
    title: 'بالاترین نرخ تبدیل بیمار',
    agent: 'مریم کریمی',
    metric: '۸۸٪',
    detail: 'تبدیل سرنخ به ویزیت',
    color: '#D9FF66',
    path: 'M2 18 C 10 16, 20 12, 30 14 C 40 16, 48 6, 58 5 C 64 4, 68 2, 70 2',
  },
]

const DONUT_CHANNELS = [
  {
    id: 'ai',
    label: 'تماس ورودی و AI',
    pct: 42,
    count: 524,
    color: '#D9FF66',
    dashArray: '115 264',
    dashOffset: 0,
  },
  {
    id: 'portal',
    label: 'پورتال و نوبت آنلاین',
    pct: 36,
    count: 449,
    color: '#8C7BFF',
    dashArray: '94 264',
    dashOffset: -119,
  },
  {
    id: 'bale',
    label: 'پیام‌رسان بله / ایتا',
    pct: 22,
    count: 275,
    color: '#5B4CE6',
    dashArray: '51 264',
    dashOffset: -217,
  },
]

const REASONS_NOT_BOOKED = [
  {
    label: 'تکمیل ظرفیت پزشک',
    pct: 34.6,
    count: 42,
    hint: 'پیشنهاد: فعال‌سازی لیست انتظار خودکار',
    color: '#8C7BFF',
  },
  {
    label: 'نیاز به استعلام هزینه',
    pct: 26.2,
    count: 31,
    hint: 'پیشنهاد: ارسال تعرفه در پیام‌رسان بله',
    color: '#D9FF66',
  },
  {
    label: 'تماس از دست رفته',
    pct: 19.8,
    count: 24,
    hint: 'وظیفه پیگیری خودکار ثبت شده است',
    color: '#8C7BFF',
  },
  {
    label: 'عدم تطابق ساعت کاری',
    pct: 12.4,
    count: 15,
    hint: 'پیشنهاد: فعال‌سازی منشی AI خارج از ساعت',
    color: '#A78BFA',
  },
]

export const ObsidianDashboardCharts: React.FC<ObsidianDashboardProps> = ({
  totalPatients,
  bookedAppointments,
  conversionRate,
  collectionRate,
  revenuePerPatient,
  missedCallRate,
}) => {
  const navigate = useNavigate()

  // Interactive states for every chart
  const [hoveredCell, setHoveredCell] = useState<{
    rowIdx: number
    colIdx: number
    level: number
  } | null>(null)
  const [activeBarIdx, setActiveBarIdx] = useState<number>(3)
  const [hoveredAgentIdx, setHoveredAgentIdx] = useState<number | null>(null)
  const [hoveredChannelId, setHoveredChannelId] = useState<string | null>(null)
  const [hoveredReasonIdx, setHoveredReasonIdx] = useState<number | null>(null)

  const activeChannel = DONUT_CHANNELS.find((c) => c.id === hoveredChannelId) || null
  const activeBar = LEADS_BARS[activeBarIdx]

  return (
    <div className="space-y-5" dir="rtl">
      {/* Shared SVG Diagonal Hatch Patterns */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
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
      {/* ROW 1: 4 INTERACTIVE HERO KPI CARDS                               */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Acid-Lime Highlight Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -4, scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => navigate('/contacts')}
          className="group relative overflow-hidden rounded-[28px] bg-[#D9FF66] p-5 text-[#141517] shadow-[0_12px_35px_rgba(217,255,102,0.16)] hover:shadow-[0_18px_42px_rgba(217,255,102,0.28)] transition-shadow cursor-pointer"
        >
          <div className="pointer-events-none absolute -top-8 -right-8 h-36 w-36 rounded-full bg-[#141517]/[0.06] transition-transform duration-500 group-hover:scale-110" />
          <div className="pointer-events-none absolute -top-3 -right-3 h-24 w-24 rounded-full bg-[#141517]/[0.06] transition-transform duration-500 group-hover:scale-115" />

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#242818] text-[#D9FF66] shadow-md transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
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

            <svg width="74" height="36" viewBox="0 0 74 36" className="shrink-0">
              {[12, 18, 24, 34, 22, 16, 10].map((h, i) => (
                <motion.rect
                  key={i}
                  initial={{ height: 4, y: 32 }}
                  animate={{ height: h, y: 36 - h }}
                  transition={{ delay: 0.06 * i, type: 'spring', stiffness: 260, damping: 20 }}
                  x={i * 10 + 2}
                  width="5.5"
                  rx="2.75"
                  fill={i === 3 ? '#141517' : 'rgba(20,21,23,0.28)'}
                />
              ))}
            </svg>
          </div>
        </motion.div>

        {/* Card 2: Booked Appointments */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -4, scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => navigate('/appointments')}
          className="group relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] hover:border-[#D9FF66]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517] transition-transform duration-300 group-hover:scale-105">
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

            <svg width="68" height="36" viewBox="0 0 68 36" className="shrink-0">
              {[12, 18, 25, 34].map((h, i) => (
                <motion.rect
                  key={i}
                  initial={{ height: 4, y: 32 }}
                  animate={{ height: h, y: 36 - h }}
                  transition={{ delay: 0.1 + 0.06 * i, type: 'spring', stiffness: 260, damping: 20 }}
                  x={i * 17 + 2}
                  width="11"
                  rx="5.5"
                  fill={i === 3 ? '#D9FF66' : 'rgba(148,163,184,0.22)'}
                />
              ))}
            </svg>
          </div>
        </motion.div>

        {/* Card 3: Conversion Rate */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -4, scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => navigate('/reports')}
          className="group relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] hover:border-[#8C7BFF]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517] transition-transform duration-300 group-hover:scale-105">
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

            <svg width="78" height="38" viewBox="0 0 78 38" className="shrink-0 overflow-visible">
              <rect x="44" y="4" width="12" height="32" rx="6" fill="rgba(217,255,102,0.14)" />
              <line x1="50" y1="6" x2="50" y2="36" stroke="#D9FF66" strokeDasharray="2 2" strokeOpacity="0.5" />
              <motion.path
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                d="M4 30 L20 23 L35 28 L50 14 L72 11"
                fill="none"
                stroke="#D9FF66"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="50" cy="14" r="3.2" fill="#141517" stroke="#D9FF66" strokeWidth="2" />
            </svg>
          </div>
        </motion.div>

        {/* Card 4: Collection Rate & SMS */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -4, scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => navigate('/invoices')}
          className="group relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] hover:border-[#8C7BFF]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#8C7BFF] text-white shadow-[0_0_16px_rgba(140,123,255,0.3)] transition-transform duration-300 group-hover:scale-105">
              <ChatBubbleLeftRightIcon className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">ضریب وصول و پیامک</span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {toPersianDigits(collectionRate || 88)}٪
              </div>
              <div className="mt-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                میانگین: {formatToman(revenuePerPatient || 4550000)}
              </div>
            </div>

            <svg width="70" height="36" viewBox="0 0 70 36" className="shrink-0">
              <line x1="2" y1="18" x2="68" y2="18" stroke="#8C7BFF" strokeDasharray="3 3" strokeOpacity="0.45" />
              {[10, 22, 14, 28, 16, 10].map((h, i) => (
                <motion.rect
                  key={i}
                  initial={{ height: 4, y: 16 }}
                  animate={{ height: h, y: 18 - h / 2 }}
                  transition={{ delay: 0.14 + 0.05 * i, type: 'spring', stiffness: 260, damping: 20 }}
                  x={i * 11 + 4}
                  width="4.5"
                  rx="2.25"
                  fill={i === 3 ? '#D9FF66' : 'rgba(140,123,255,0.55)'}
                />
              ))}
            </svg>
          </div>
        </motion.div>
      </div>

      {/* ================================================================= */}
      {/* ROW 2: INTERACTIVE HEATMAP + HATCHED BAR CHART + TOP AGENTS       */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Interactive Heatmap Matrix */}
        <div className="lg:col-span-4 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-[#26282B] text-slate-700 dark:text-slate-200">
                  <MicrophoneIcon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  پراکندگی تماس و پیام روزانه
                </h3>
              </div>

              <AnimatePresence mode="wait">
                {hoveredCell ? (
                  <motion.span
                    key={`${hoveredCell.rowIdx}-${hoveredCell.colIdx}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="rounded-full bg-[#8C7BFF]/20 border border-[#8C7BFF]/40 px-2.5 py-1 text-[10px] font-extrabold text-[#B8ACFF]"
                  >
                    {DAYS_FULL_FA[hoveredCell.colIdx]} •{' '}
                    {toPersianDigits(HEATMAP_LEVEL_CALLS[hoveredCell.level])} تماس
                  </motion.span>
                ) : (
                  <motion.button
                    key="more"
                    type="button"
                    onClick={() => navigate('/calls')}
                    aria-label="مشاهده تاریخچه تماس‌ها"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/10 text-slate-400 hover:border-[#D9FF66]/50 hover:text-white transition-colors cursor-pointer"
                  >
                    <EllipsisHorizontalIcon className="h-4 w-4" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Dynamic slot subtitle when hovering */}
            <div className="h-5 mb-2 flex items-center justify-between text-[10px] text-slate-400">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#4A466B]" /> &gt;۳۰۰</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#685EC2]" /> &gt;۵۰۰</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#8C7BFF]" /> &gt;۷۰۰</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#B5A8FF]" /> &gt;۹۰۰</span>
              </div>
              {hoveredCell && (
                <span className="font-bold text-[#D9FF66]">
                  {HEATMAP_ROWS[hoveredCell.rowIdx].slot}
                </span>
              )}
            </div>

            {/* 5x7 Interactive Heatmap Grid */}
            <div className="space-y-1.5">
              {HEATMAP_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="grid grid-cols-8 items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 tabular-nums">{row.label}</span>
                  {row.cells.map((lvl, cIdx) => {
                    const isHovered = hoveredCell?.rowIdx === rIdx && hoveredCell?.colIdx === cIdx
                    const bgClass =
                      lvl === 4
                        ? 'bg-[#B2A4FF]'
                        : lvl === 3
                          ? 'bg-[#8C7BFF]'
                          : lvl === 2
                            ? 'bg-[#6359B3]'
                            : lvl === 1
                              ? 'bg-[#3C385E]'
                              : 'bg-[#26282B]'
                    return (
                      <motion.button
                        key={cIdx}
                        type="button"
                        whileHover={{ scale: 1.14, zIndex: 10 }}
                        onMouseEnter={() => setHoveredCell({ rowIdx: rIdx, colIdx: cIdx, level: lvl })}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => navigate('/calls')}
                        className={cn(
                          'relative h-7 rounded-lg transition-all cursor-pointer overflow-hidden',
                          bgClass,
                          isHovered && 'ring-2 ring-[#D9FF66] shadow-[0_0_12px_rgba(217,255,102,0.45)]'
                        )}
                        title={`${DAYS_FULL_FA[cIdx]} (${row.slot}): ${toPersianDigits(HEATMAP_LEVEL_CALLS[lvl])} تماس`}
                      >
                        {lvl === 0 && (
                          <svg className="h-full w-full" preserveAspectRatio="none">
                            <rect width="100%" height="100%" fill="url(#hatch-dark)" />
                          </svg>
                        )}
                      </motion.button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-8 gap-1.5 text-center text-[10px] font-bold text-slate-400">
            <span />
            {DAYS_FA.map((d, i) => (
              <span
                key={d}
                className={cn(
                  'transition-colors',
                  hoveredCell?.colIdx === i && 'text-[#D9FF66] font-extrabold'
                )}
              >
                {d}
              </span>
            ))}
          </div>
        </div>

        {/* 2. Interactive Hatched Capsule Bar Chart */}
        <div className="lg:col-span-4 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-[#26282B] text-slate-700 dark:text-slate-200">
                <ChartBarIcon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  پذیرش بیماران در هفته
                </h3>
                <p className="text-[10px] text-slate-400">
                  روی هر ستون هاور یا کلیک کنید
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#D9FF66]/15 border border-[#D9FF66]/35 px-2.5 py-1 text-[10px] font-extrabold text-[#D9FF66] tabular-nums">
              {activeBar.fullDay}: {toPersianDigits(activeBar.val)} بیمار
            </span>
          </div>

          <div className="relative flex items-end justify-between gap-2.5 h-48 pt-10 px-1">
            {LEADS_BARS.map((bar, idx) => {
              const isActive = idx === activeBarIdx
              return (
                <button
                  key={bar.day}
                  type="button"
                  onMouseEnter={() => setActiveBarIdx(idx)}
                  onClick={() => setActiveBarIdx(idx)}
                  className="relative flex-1 flex flex-col items-center h-full justify-end group cursor-pointer focus:outline-none"
                >
                  {/* Animated Floating Tooltip on Active/Hovered Bar */}
                  {isActive && (
                    <motion.div
                      layoutId="active-bar-tooltip"
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      className="absolute -top-9 z-20 flex flex-col items-center pointer-events-none"
                    >
                      <span className="mb-1 rounded-full bg-[#26282B] border border-[#D9FF66]/45 px-2 py-0.5 text-[9px] font-black text-[#D9FF66] shadow-md whitespace-nowrap">
                        {bar.delta}
                      </span>
                      <div className="rounded-2xl bg-[#141517]/95 border border-white/15 px-2.5 py-1.5 text-center shadow-2xl backdrop-blur-md">
                        <div className="text-[9px] text-slate-400 whitespace-nowrap">{bar.fullDay}</div>
                        <div className="text-xs font-black text-white tabular-nums">
                          {toPersianDigits(bar.val)}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Top Glowing Dot */}
                  <motion.span
                    animate={{
                      scale: isActive ? 1.35 : 1,
                      backgroundColor: isActive ? '#FFFFFF' : '#D9FF66',
                    }}
                    className={cn(
                      'mb-1.5 h-2 w-2 rounded-full transition-shadow',
                      isActive && 'ring-4 ring-[#D9FF66]/40'
                    )}
                  />

                  {/* Animated Capsule Bar */}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${bar.pct}%` }}
                    transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                    className={cn(
                      'relative w-full max-w-[36px] rounded-full overflow-hidden transition-all duration-200',
                      isActive
                        ? 'bg-[#D9FF66] shadow-[0_0_26px_rgba(217,255,102,0.42)]'
                        : 'bg-[#26282B] border border-white/[0.06] group-hover:border-[#D9FF66]/50'
                    )}
                  >
                    {!isActive && (
                      <svg className="h-full w-full" preserveAspectRatio="none">
                        <rect width="100%" height="100%" fill="url(#hatch-lime)" />
                      </svg>
                    )}
                  </motion.div>

                  <span
                    className={cn(
                      'mt-2 text-[10px] font-bold transition-colors',
                      isActive ? 'text-[#D9FF66] font-extrabold' : 'text-slate-400 group-hover:text-slate-200'
                    )}
                  >
                    {bar.day}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 3. Interactive Top Performing Agents */}
        <div className="lg:col-span-4 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              برترین پزشکان و اپراتورها
            </h3>
            <span className="rounded-full bg-[#D9FF66]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-[#D9FF66]">
              نرخ بی‌پاسخ: {toPersianDigits(missedCallRate || 4.8)}٪
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {TOP_AGENTS.map((item, idx) => {
              const isHov = hoveredAgentIdx === idx
              return (
                <motion.div
                  key={idx}
                  onMouseEnter={() => setHoveredAgentIdx(idx)}
                  onMouseLeave={() => setHoveredAgentIdx(null)}
                  onClick={() => navigate('/reports')}
                  whileHover={{ x: -3 }}
                  className={cn(
                    'flex items-center justify-between gap-3 py-3.5 px-2 -mx-2 rounded-2xl transition-colors cursor-pointer',
                    isHov && 'bg-slate-50 dark:bg-white/[0.04]'
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                      {item.title}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>{item.agent} — {item.metric}</span>
                      {isHov && (
                        <motion.span
                          initial={{ opacity: 0, x: 4 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="rounded-full bg-[#8C7BFF]/20 px-2 py-0.5 text-[9px] font-bold text-[#B8ACFF]"
                        >
                          {item.detail}
                        </motion.span>
                      )}
                    </div>
                  </div>
                  <svg width="74" height="24" viewBox="0 0 74 24" className="shrink-0 overflow-visible">
                    <motion.path
                      d={item.path}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={isHov ? 3 : 2.1}
                      strokeLinecap="round"
                      animate={{ strokeWidth: isHov ? 3 : 2.1 }}
                    />
                  </svg>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* ROW 3: INTERACTIVE DONUT (NO ORANGE!) + REASONS NOT BOOKED        */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Donut Chart: Marketing & Acquisition Channels (Lime + Lavender + Deep Violet) */}
        <div className="lg:col-span-5 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              کانال‌های جذب بیمار
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              {activeChannel ? activeChannel.label : 'ماه جاری'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90 overflow-visible">
                <circle cx="60" cy="60" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
                {DONUT_CHANNELS.map((ch) => {
                  const isHov = hoveredChannelId === ch.id
                  const isDimmed = hoveredChannelId !== null && !isHov
                  return (
                    <circle
                      key={ch.id}
                      cx="60"
                      cy="60"
                      r="42"
                      fill="none"
                      stroke={ch.color}
                      strokeWidth={isHov ? 18 : 14}
                      strokeDasharray={ch.dashArray}
                      strokeDashoffset={ch.dashOffset}
                      strokeLinecap="round"
                      opacity={isDimmed ? 0.32 : 1}
                      onMouseEnter={() => setHoveredChannelId(ch.id)}
                      onMouseLeave={() => setHoveredChannelId(null)}
                      className="transition-all duration-250 cursor-pointer"
                    />
                  )
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <AnimatePresence mode="wait">
                  {activeChannel ? (
                    <motion.div
                      key={activeChannel.id}
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      className="flex flex-col items-center"
                    >
                      <span className="text-[10px] font-bold text-slate-400">
                        {toPersianDigits(activeChannel.pct)}٪ سهم
                      </span>
                      <span className="text-lg font-black text-white tabular-nums">
                        {toPersianDigits(activeChannel.count)}
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="total"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      className="flex flex-col items-center"
                    >
                      <span className="text-[10px] font-bold text-slate-400">کل سرنخ‌ها</span>
                      <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                        {toPersianDigits(totalPatients || 1248)}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2 text-xs">
              {DONUT_CHANNELS.map((ch) => {
                const isHov = hoveredChannelId === ch.id
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onMouseEnter={() => setHoveredChannelId(ch.id)}
                    onMouseLeave={() => setHoveredChannelId(null)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-all cursor-pointer',
                      isHov ? 'bg-white/[0.06] scale-[1.02]' : 'hover:bg-white/[0.03]'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: ch.color }}
                      />
                      <span className="text-slate-700 dark:text-slate-200 font-bold">
                        {ch.label}
                      </span>
                    </div>
                    <span className="font-extrabold text-slate-500 dark:text-slate-300 tabular-nums">
                      {toPersianDigits(ch.pct)}٪
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Interactive Reasons Not Booked */}
        <div className="lg:col-span-7 rounded-[28px] border border-slate-200/80 bg-white p-5 dark:border-white/[0.06] dark:bg-[#1E2022]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ExclamationCircleIcon className="h-4 w-4 text-[#8C7BFF]" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                دلایل عدم ثبت نوبت (تحلیل ریزش)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {hoveredReasonIdx !== null
                ? REASONS_NOT_BOOKED[hoveredReasonIdx].hint
                : '۳۰ روز اخیر'}
            </span>
          </div>

          <div className="space-y-3">
            {REASONS_NOT_BOOKED.map((item, idx) => {
              const isHov = hoveredReasonIdx === idx
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => setHoveredReasonIdx(idx)}
                  onMouseLeave={() => setHoveredReasonIdx(null)}
                  className={cn(
                    'space-y-1.5 rounded-2xl p-2 -mx-2 transition-colors cursor-pointer',
                    isHov && 'bg-slate-50 dark:bg-white/[0.04]'
                  )}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700 dark:text-slate-200">{item.label}</span>
                      {isHov && (
                        <motion.span
                          initial={{ opacity: 0, x: 4 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="rounded-full bg-[#8C7BFF]/20 px-2 py-0.5 text-[10px] font-bold text-[#B8ACFF]"
                        >
                          {toPersianDigits(item.count)} مورد
                        </motion.span>
                      )}
                    </div>
                    <span className="font-black text-slate-900 dark:text-white tabular-nums">
                      {toPersianDigits(item.pct)}٪
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-[#26282B] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(item.pct * 2.4, 100)}%` }}
                      transition={{ duration: 0.7, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className={cn(
                        'h-full rounded-full transition-all duration-200',
                        isHov && 'brightness-110 shadow-[0_0_12px_rgba(140,123,255,0.4)]'
                      )}
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
