import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Chip } from '@heroui/react'
import {
  PhoneIcon,
  CpuChipIcon,
  CalendarDaysIcon,
  ShieldCheckIcon,
  DocumentTextIcon,
  TvIcon,
  UsersIcon,
  BuildingOffice2Icon,
  SparklesIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  ArrowLeftIcon,
  LockClosedIcon,
  ServerStackIcon,
} from '@heroicons/react/24/outline'
import { useUIStore } from '../../../stores/uiStore'
import { useAuthStore } from '../../../stores/authStore'
import { formatToman } from '../../../lib/currency'
import { toPersianDigits } from '../../../lib/numerals'
import { cn } from '../../../lib/utils'

const FEATURES = [
  {
    title: 'تلفن نرم‌افزاری SIP و کیپد DTMF',
    desc: 'شماره‌گیری مستقیم تحت وب با WebRTC/WSS، پشتیبانی دوخطه، ضبط مکالمه و پاپ‌آپ آنی پرونده مشتری.',
    icon: <PhoneIcon className="h-6 w-6" />,
  },
  {
    title: 'منشی هوش مصنوعی و IVR گرافیکی',
    desc: 'طراحی بصری درخت تماس، تشخیص نیت تماس‌گیرنده به زبان فارسی و نوبت‌دهی خودکار ۲۴ ساعته.',
    icon: <CpuChipIcon className="h-6 w-6" />,
  },
  {
    title: 'تقویم اجرایی شمسی و نوبت‌دهی',
    desc: 'تقویم هجری شمسی دقیق با یادآور پیامکی خودکار، مدیریت شیفت کارشناسان و رزرو آنلاین.',
    icon: <CalendarDaysIcon className="h-6 w-6" />,
  },
  {
    title: 'CRM یکپارچه با استانداردهای ایران',
    desc: 'اعتبارسنجی خودکار کد ملی، شماره موبایل و شبا به همراه تایم‌لاین کامل تماس‌ها، فاکتورها و یادداشت‌ها.',
    icon: <UsersIcon className="h-6 w-6" />,
  },
  {
    title: 'فاکتور رسمی و دفتر کل غیرقابل تغییر',
    desc: 'تنظیمات مالی مستقل برای هر شعبه، محاسبه خودکار مالیات، چاپ رسید حرارتی و دفتر کل Immutable.',
    icon: <DocumentTextIcon className="h-6 w-6" />,
  },
  {
    title: 'مانیتور دیواری زنده (TV Wallboard)',
    desc: 'نمایشگر تمام‌صفحه مخصوص تلویزیون اتاق عملیات با نرخ پاسخگویی SLA، صف تماس و امتیاز کیفی AI.',
    icon: <TvIcon className="h-6 w-6" />,
  },
  {
    title: 'بازیابی خودکار تماس‌های بی‌پاسخ',
    desc: 'ارسال فوری پیامک هوشمند با لینک پورتال مشتریان به محض از دست رفتن تماس ورودی.',
    icon: <SparklesIcon className="h-6 w-6" />,
  },
  {
    title: 'پورتال سلف‌سرویس مشتریان (OTP)',
    desc: 'مسیر مجزا برای مشتریان جهت ورود با کد یکبارمصرف، مشاهده نوبت‌ها، فاکتورها و درخواست تماس مجدد.',
    icon: <ShieldCheckIcon className="h-6 w-6" />,
  },
  {
    title: 'معماری چندشعبه‌ای و وایت‌لیبل',
    desc: 'مدیریت متمرکز شعب با تنظیمات ماژولار مستقل، کنترل دسترسی نقش‌محور (RBAC) و برندینگ اختصاصی.',
    icon: <BuildingOffice2Icon className="h-6 w-6" />,
  },
]

const PLANS = [
  {
    name: 'استارتر (Starter)',
    price: '۱۹,۰۰۰,۰۰۰',
    period: 'لایسنس سالانه On-Premise',
    desc: 'مناسب مطب‌ها، کلینیک‌های تک‌شعبه و تیم‌های فروش تا ۱۰ اپراتور',
    popular: false,
    items: [
      'حداکثر ۱۰ داخلی و اپراتور همزمان',
      'CRM کامل + نوبت‌دهی شمسی + فاکتور رسمی',
      'کیپد SIP Softphone و ضبط مکالمات',
      'پورتال مشتریان با ورود OTP',
    ],
  },
  {
    name: 'حرفه‌ای (Pro)',
    price: '۴۲,۰۰۰,۰۰۰',
    period: 'لایسنس سالانه On-Premise',
    desc: 'انتخاب برتر کلینیک‌های تخصصی، آموزشگاه‌ها و مراکز تماس حرفه‌ای',
    popular: true,
    items: [
      'حداکثر ۳۰ اپراتور + مدیریت چندشعبه‌ای',
      'منشی هوش مصنوعی + IVR گرافیکی',
      'کمپین‌های تماس خروجی هوشمند + DNC',
      'بازیابی آنی تماس بی‌پاسخ + TV Wallboard',
    ],
  },
  {
    name: 'سازمانی (Enterprise)',
    price: 'توافقی / اختصاصی',
    period: 'لایسنس نامحدود + سورس / وایت‌لیبل',
    desc: 'مخصوص هلدینگ‌ها، بیمارستان‌ها و سازمان‌های با الزامات امنیتی بالا',
    popular: false,
    items: [
      'اپراتور و شعبه نامحدود + وایت‌لیبل کامل',
      'ارزیابی کیفی مکالمات با هوش مصنوعی (AI QA)',
      'رمزنگاری AES-256-GCM فایل‌های صوتی',
      'وب‌هوک‌های اختصاصی، API کامل و SLA پشتیبانی',
    ],
  },
]

export const LandingPage: React.FC = () => {
  const navigate = useNavigate()
  const { theme, setThemeMode } = useUIStore()
  const { isAuthenticated } = useAuthStore()

  // Interactive ROI Calculator State
  const [missedCallsPerDay, setMissedCallsPerDay] = useState(12)
  const [avgOrderToman, setAvgOrderToman] = useState(1500000)
  const recoveredMonthlyRevenue = Math.round(missedCallsPerDay * 26 * 0.35 * avgOrderToman)

  return (
    <div
      className="min-h-[100dvh] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      dir="rtl"
    >
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25">
              <PhoneIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-black tracking-tight">VoiceReach OS</div>
              <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                Enterprise v2.0
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-blue-600 transition-colors">
              امکانات سازمانی
            </a>
            <a href="#roi" className="hover:text-blue-600 transition-colors">
              ماشین‌حساب بازگشت سرمایه
            </a>
            <a href="#security" className="hover:text-blue-600 transition-colors">
              امنیت On-Premise
            </a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">
              تعرفه لایسنس
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label="تغییر حالت شب و روز"
              onPress={() => setThemeMode(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? (
                <SunIcon className="h-5 w-5 text-amber-400" />
              ) : (
                <MoonIcon className="h-5 w-5 text-slate-600" />
              )}
            </Button>

            <Button size="sm" variant="secondary" onPress={() => navigate('/portal')}>
              پورتال مشتریان
            </Button>

            <Button
              size="sm"
              variant="primary"
              onPress={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
            >
              {isAuthenticated ? 'ورود به داشبورد' : 'ورود پرسنل'}
            </Button>
          </div>
        </div>
      </header>

      {/* Split Hero Section */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <Chip size="sm" variant="soft" color="accent" className="font-bold">
                نسل جدید سیستم‌عامل مرکز تماس، CRM و هوش مصنوعی فارسی (۱۰۰٪ بومی و On-Premise)
              </Chip>

              <h1 className="text-3xl sm:text-5xl font-black leading-[1.3] tracking-tight text-slate-900 dark:text-white">
                دیگر هیچ تماس و مشتری را{' '}
                <span className="text-blue-600 dark:text-blue-400">از دست ندهید</span>
              </h1>

              <p className="text-sm sm:text-base leading-8 text-slate-600 dark:text-slate-300 max-w-2xl">
                VoiceReach OS تلفن اینترنتی (VoIP/SIP)، پرونده هوشمند مشتریان، تقویم نوبت‌دهی شمسی،
                فاکتور رسمی و منشی هوش مصنوعی را روی سرور اختصاصی خودتان یکپارچه می‌کند — بدون وابستگی
                به ابر خارجی و با امنیت رمزنگاری‌شده.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  size="lg"
                  variant="primary"
                  onPress={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
                  className="font-extrabold px-6"
                >
                  <span>شروع کار با پنل سازمانی</span>
                  <ArrowLeftIcon className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onPress={() => navigate('/portal')}
                  className="font-bold px-6"
                >
                  مشاهده پورتال مشتریان (OTP)
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 dark:border-slate-800 max-w-lg">
                <div>
                  <div className="text-xl font-black text-blue-600">+۳۵٪</div>
                  <div className="text-[11px] text-slate-500">افزایش نرخ تبدیل تماس</div>
                </div>
                <div>
                  <div className="text-xl font-black text-emerald-600">۱۰۰٪</div>
                  <div className="text-[11px] text-slate-500">اجرای آفلاین و محلی</div>
                </div>
                <div>
                  <div className="text-xl font-black text-amber-500">&lt;۳۰ms</div>
                  <div className="text-[11px] text-slate-500">پاپ‌آپ آنی پرونده مشتری</div>
                </div>
              </div>
            </div>

            {/* Live Interactive Preview Card */}
            <div className="lg:col-span-5">
              <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl rounded-3xl overflow-hidden">
                <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-extrabold">نمایش زنده میز کار منشی</span>
                  </div>
                  <Chip size="sm" variant="soft" color="success">
                    تماس ورودی
                  </Chip>
                </div>
                <Card.Content className="p-5 space-y-4">
                  <div className="flex items-center justify-between rounded-2xl bg-blue-50 dark:bg-blue-950/50 p-4 border border-blue-100 dark:border-blue-900/50">
                    <div>
                      <div className="text-sm font-black text-slate-900 dark:text-white">
                        دکتر سارا محمدی (مشتری VIP)
                      </div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5" dir="ltr">
                        0912 345 6789
                      </div>
                    </div>
                    <Chip size="sm" variant="primary" color="accent">
                      نوبت فردا ۱۰:۳۰
                    </Chip>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5">
                      <span className="text-slate-500">تشخیص نیت هوش مصنوعی:</span>
                      <span className="font-bold text-emerald-600">تغییر ساعت نوبت</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5">
                      <span className="text-slate-500">مانده مالی در CRM:</span>
                      <span className="font-bold text-slate-900 dark:text-white">تسویه کامل</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5">
                      <span className="text-slate-500">بازیابی تماس بی‌پاسخ:</span>
                      <span className="font-bold text-blue-600">پیامک خودکار فعال</span>
                    </div>
                  </div>
                </Card.Content>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 9-Module Bento Grid */}
      <section id="features" className="py-16 bg-white dark:bg-slate-900/50 border-y border-slate-200/70 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              ۹ ماژول یکپارچه در یک سیستم‌عامل سازمانی
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              هر ماژول دارای پنل تنظیمات اختصاصی، سطوح دسترسی مجزا و گزارش‌گیری لحظه‌ای است.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <Card
                key={f.title}
                className="border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 hover:border-blue-500/40 transition-colors"
              >
                <Card.Content className="p-5 space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
                    {f.icon}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{f.desc}</p>
                </Card.Content>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive ROI Calculator */}
      <section id="roi" className="py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Card className="border border-blue-200 dark:border-blue-900/50 bg-white dark:bg-slate-900 shadow-xl rounded-3xl">
            <Card.Content className="p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-1">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  ماشین‌حساب بازگشت سرمایه (ROI)
                </h2>
                <p className="text-xs text-slate-500">
                  ببینید تنها با بازیابی ۳۵٪ تماس‌های بی‌پاسخ، ماهانه چقدر به درآمد شما اضافه می‌شود
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>تماس‌های بی‌پاسخ روزانه:</span>
                    <span className="text-blue-600">{toPersianDigits(missedCallsPerDay)} تماس</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={60}
                    value={missedCallsPerDay}
                    onChange={(e) => setMissedCallsPerDay(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>میانگین ارزش هر مشتری / فاکتور:</span>
                    <span className="text-blue-600">{formatToman(avgOrderToman)}</span>
                  </div>
                  <input
                    type="range"
                    min={300000}
                    max={10000000}
                    step={100000}
                    value={avgOrderToman}
                    onChange={(e) => setAvgOrderToman(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-5 text-center space-y-1">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  درآمد ماهانه بازیابی‌شده با VoiceReach OS
                </div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  {formatToman(recoveredMonthlyRevenue)}
                </div>
              </div>
            </Card.Content>
          </Card>
        </div>
      </section>

      {/* On-Premise Security Band */}
      <section id="security" className="py-12 bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <LockClosedIcon className="h-7 w-7 text-emerald-400 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold">رمزنگاری AES-256-GCM و Ed25519</h3>
              <p className="text-xs text-slate-400 mt-1 leading-6">
                تمامی فایل‌های ضبط مکالمه رمزنگاری شده و لایسنس آفلاین بدون نیاز به اینترنت بررسی می‌شود.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ServerStackIcon className="h-7 w-7 text-blue-400 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold">نصب کامل On-Premise با Docker</h3>
              <p className="text-xs text-slate-400 mt-1 leading-6">
                اطلاعات مشتریان هرگز از سرور سازمان شما خارج نمی‌شود؛ آماده استقرار در شبکه داخلی.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="h-7 w-7 text-amber-400 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold">استاندارد OWASP 2026 و دفتر کل امن</h3>
              <p className="text-xs text-slate-400 mt-1 leading-6">
                مجهز به محافظت SSRF، کلید Idempotency در صدور فاکتور، و گزارش کامل Audit Log.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Tier Commercial Licensing */}
      <section id="pricing" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              بسته‌های لایسنس تجاری VoiceReach OS
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              نصب روی سرور اختصاصی شما بدون هزینه ماهانه به ازای هر دقیقه مکالمه
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PLANS.map((plan) => (
              <Card
                key={plan.name}
                className={cn(
                  'border rounded-3xl bg-white dark:bg-slate-900',
                  plan.popular
                    ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-xl'
                    : 'border-slate-200 dark:border-slate-800'
                )}
              >
                <Card.Content className="p-6 flex flex-col justify-between h-full space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-black text-slate-900 dark:text-white">
                        {plan.name}
                      </h3>
                      {plan.popular && (
                        <Chip size="sm" variant="primary" color="accent">
                          پرفروش‌ترین
                        </Chip>
                      )}
                    </div>
                    <div>
                      <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                        {plan.price}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{plan.period}</div>
                    </div>
                    <p className="text-xs text-slate-500 leading-6">{plan.desc}</p>
                    <ul className="space-y-2.5 pt-2">
                      {plan.items.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <CheckIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    fullWidth
                    variant={plan.popular ? 'primary' : 'secondary'}
                    onPress={() => navigate('/login')}
                  >
                    درخواست دمو و فعال‌سازی
                  </Button>
                </Card.Content>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© ۱۴۰۵ VoiceReach OS — سیستم‌عامل هوشمند ارتباطات و مرکز تماس</span>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-blue-600">
              ورود پرسنل
            </Link>
            <Link to="/portal" className="hover:text-blue-600">
              پورتال مشتریان
            </Link>
            <Link to="/setup" className="hover:text-blue-600">
              ویزارد نصب اولیه
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
