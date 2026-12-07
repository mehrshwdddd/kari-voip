import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Switch } from '@heroui/react'
import { CheckCircleIcon, PhotoIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { FileUpload } from '../devigner/FileUpload'
import { notify } from '../../lib/notify'
import type { InvoicePdfSettings } from '../../lib/pdfGenerator'
import { cn } from '../../lib/utils'

interface InvoicePdfSettingsStudioProps {
  onSaved?: () => void
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Rich PDF Template & Company Identity Customization Studio:
 * - Orientation (Portrait/Landscape), Paper Size (A4/A5), Official/Modern/Minimal Templates
 * - Company Logo & Official Stamp upload via Devigner FileUpload
 * - Iranian Seller Tax Identity (National ID, Economic Code, Reg No, Postal Code, Address)
 */
export const InvoicePdfSettingsStudio: React.FC<InvoicePdfSettingsStudioProps> = ({ onSaved }) => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<InvoicePdfSettings>({
    pdf_orientation: 'portrait',
    pdf_paper_size: 'a4',
    pdf_template: 'official_iran',
    pdf_header_color: '#0f172a',
    company_logo_data: null,
    company_stamp_data: null,
    company_economic_code: '',
    company_national_id: '',
    company_registration_no: '',
    company_postal_code: '',
    company_address: '',
    footer_text: 'با تشکر از اعتماد شما — این صورت‌حساب به صورت سیستمی صادر گردیده است.',
    show_official_stamp: true,
    show_amount_in_words: true,
  })

  const { data } = useQuery<Partial<InvoicePdfSettings>>({
    queryKey: ['module-settings', 'billing'],
    queryFn: async () => {
      const res = await apiClient.get('/module-settings/billing')
      return res.data?.data ?? {}
    },
  })

  useEffect(() => {
    if (data) setForm((prev) => ({ ...prev, ...data }))
  }, [data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put('/module-settings/billing', { settings: form })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-settings', 'billing'] })
      notify.success('تنظیمات قالب PDF و هویت شرکت ذخیره شد')
      onSaved?.()
    },
    onError: () => {
      notify.error('خطا در ذخیره تنظیمات PDF')
    },
  })

  return (
    <div className="space-y-5" dir="rtl">
      {/* Layout & Paper Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            جهت صفحه چاپی
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {(
              [
                { id: 'portrait', label: 'عمودی' },
                { id: 'landscape', label: 'افقی' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm((p) => ({ ...p, pdf_orientation: opt.id }))}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer',
                  form.pdf_orientation === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            سایز کاغذ
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {(
              [
                { id: 'a4', label: 'A4 رسمی' },
                { id: 'a5', label: 'A5 نیم‌برگ' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm((p) => ({ ...p, pdf_paper_size: opt.id }))}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer',
                  form.pdf_paper_size === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            رنگ هدر و کادر فاکتور
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={form.pdf_header_color || '#0f172a'}
              onChange={(e) => setForm((p) => ({ ...p, pdf_header_color: e.target.value }))}
              className="h-10 w-12 rounded-xl border border-slate-300 cursor-pointer"
            />
            <input
              type="text"
              dir="ltr"
              value={form.pdf_header_color || '#0f172a'}
              onChange={(e) => setForm((p) => ({ ...p, pdf_header_color: e.target.value }))}
              className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* Form Template Style */}
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          نوع قالب صورت‌حساب
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(
            [
              {
                id: 'official_iran',
                title: 'فاکتور رسمی استاندارد ایران',
                desc: 'دارای جدول مشخصات فروشنده، کد اقتصادی، شناسه ملی و کد پستی',
              },
              {
                id: 'modern_corporate',
                title: 'قالب مدرن شرکتی',
                desc: 'طراحی مینیمال با تمرکز بر لوگوی برند و جدول خوانا',
              },
              {
                id: 'clinic_minimal',
                title: 'رسید خدمات کلینیکی',
                desc: 'مناسب مطب‌ها، کلینیک‌ها و مراکز مشاوره و پذیرش سریع',
              },
            ] as const
          ).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setForm((p) => ({ ...p, pdf_template: tpl.id }))}
              className={cn(
                'rounded-2xl border p-3 text-right transition-all cursor-pointer space-y-1',
                form.pdf_template === tpl.id
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                  : 'border-slate-200 dark:border-slate-800'
              )}
            >
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                {tpl.title}
              </div>
              <div className="text-[11px] text-slate-500 leading-5">{tpl.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Logo & Official Stamp Uploads via Devigner FileUpload */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <PhotoIcon className="h-4 w-4 text-blue-600" />
              لوگوی شرکت (PNG / JPG)
            </span>
            {form.company_logo_data && (
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, company_logo_data: null }))}
                className="text-[11px] font-bold text-rose-500 cursor-pointer"
              >
                حذف لوگو
              </button>
            )}
          </div>
          {form.company_logo_data && (
            <img
              src={form.company_logo_data}
              alt="لوگوی شرکت"
              className="h-14 rounded-xl border border-slate-200 p-1.5 bg-white object-contain"
            />
          )}
          <FileUpload
            accept="image/png,image/jpeg,image/webp"
            maxSizeMB={2}
            onFileSelect={async (file) => {
              const dataUrl = await fileToDataUrl(file)
              setForm((p) => ({ ...p, company_logo_data: dataUrl }))
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <PhotoIcon className="h-4 w-4 text-emerald-600" />
              مهر و امضای دیجیتال شرکت
            </span>
            {form.company_stamp_data && (
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, company_stamp_data: null }))}
                className="text-[11px] font-bold text-rose-500 cursor-pointer"
              >
                حذف مهر
              </button>
            )}
          </div>
          {form.company_stamp_data && (
            <img
              src={form.company_stamp_data}
              alt="مهر شرکت"
              className="h-14 rounded-xl border border-slate-200 p-1.5 bg-white object-contain"
            />
          )}
          <FileUpload
            accept="image/png,image/jpeg,image/webp"
            maxSizeMB={2}
            onFileSelect={async (file) => {
              const dataUrl = await fileToDataUrl(file)
              setForm((p) => ({ ...p, company_stamp_data: dataUrl }))
            }}
          />
        </div>
      </div>

      {/* Seller Legal Identity Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">شناسه ملی</label>
          <input
            type="text"
            dir="ltr"
            value={form.company_national_id || ''}
            onChange={(e) => setForm((p) => ({ ...p, company_national_id: e.target.value }))}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">کد اقتصادی</label>
          <input
            type="text"
            dir="ltr"
            value={form.company_economic_code || ''}
            onChange={(e) => setForm((p) => ({ ...p, company_economic_code: e.target.value }))}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">شماره ثبت</label>
          <input
            type="text"
            dir="ltr"
            value={form.company_registration_no || ''}
            onChange={(e) => setForm((p) => ({ ...p, company_registration_no: e.target.value }))}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">کد پستی ۱۰ رقمی</label>
          <input
            type="text"
            dir="ltr"
            value={form.company_postal_code || ''}
            onChange={(e) => setForm((p) => ({ ...p, company_postal_code: e.target.value }))}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">نشانی کامل شرکت</label>
          <input
            type="text"
            value={form.company_address || ''}
            onChange={(e) => setForm((p) => ({ ...p, company_address: e.target.value }))}
            placeholder="تهران، خیابان ولیعصر، برج..."
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">متن پانویس فاکتور</label>
          <input
            type="text"
            value={form.footer_text || ''}
            onChange={(e) => setForm((p) => ({ ...p, footer_text: e.target.value }))}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span>نمایش مهر و امضا</span>
            <Switch
              size="sm"
              isSelected={Boolean(form.show_official_stamp)}
              onChange={(v) => setForm((p) => ({ ...p, show_official_stamp: v }))}
            >
              <Switch.Content className="cursor-pointer">
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Content>
            </Switch>
          </div>
        </div>

        <Button
          variant="primary"
          isDisabled={saveMutation.isPending}
          onPress={() => saveMutation.mutate()}
        >
          <CheckCircleIcon className="h-4 w-4" />
          {saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات قالب PDF'}
        </Button>
      </div>
    </div>
  )
}
