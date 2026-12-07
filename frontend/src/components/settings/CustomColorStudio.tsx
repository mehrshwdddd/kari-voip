import React, { useState } from 'react'
import { Button } from '@heroui/react'
import { SwatchIcon, PlusIcon, TrashIcon, CheckIcon } from '@heroicons/react/24/outline'
import { BRAND_PALETTES, useUIStore } from '../../stores/uiStore'
import { notify } from '../../lib/notify'
import { cn } from '../../lib/utils'

interface CustomColorStudioProps {
  compact?: boolean
}

/**
 * Full Custom Color Picker + Saved User Palette Studio:
 * - Native full-spectrum color picker + HEX input
 * - Save custom named colors permanently to user palette (`localStorage` + instant live CSS preview)
 * - Built-in presets + user's saved custom swatches
 */
export const CustomColorStudio: React.FC<CustomColorStudioProps> = ({ compact = false }) => {
  const {
    brandPalette,
    brandPrimaryColor,
    setBrandPalette,
    setBrandPrimaryColor,
    savedCustomColors,
    addSavedCustomColor,
    removeSavedCustomColor,
  } = useUIStore()

  const [pickerHex, setPickerHex] = useState(brandPrimaryColor || '#2563eb')
  const [colorName, setColorName] = useState('')

  const handleLivePick = (hex: string) => {
    setPickerHex(hex)
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      setBrandPrimaryColor(hex)
    }
  }

  const handleSaveColor = () => {
    if (!/^#[0-9A-Fa-f]{6}$/.test(pickerHex)) {
      notify.warning('کد رنگ معتبر نیست', 'لطفاً یک کد HEX شش‌رقمی مانند #2563eb انتخاب کنید.')
      return
    }
    addSavedCustomColor(colorName || `رنگ من (${pickerHex})`, pickerHex)
    setColorName('')
    notify.success('رنگ دلخواه شما ذخیره شد', 'این رنگ به پالت شخصی شما اضافه و روی سیستم اعمال گردید.')
  }

  return (
    <div className="space-y-3.5" dir="rtl">
      {/* Presets */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <SwatchIcon className="h-3.5 w-3.5 text-blue-600" />
            پالت‌های آماده سازمانی
          </span>
          <span className="text-[10px] font-mono text-slate-400" dir="ltr">
            {brandPrimaryColor.toUpperCase()}
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {BRAND_PALETTES.map((p) => (
            <button
              key={p.key}
              type="button"
              title={p.label}
              onClick={() => {
                setPickerHex(p.hex)
                setBrandPalette(p.key)
              }}
              style={{ backgroundColor: p.hex }}
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full mx-auto transition-transform cursor-pointer',
                p.key === 'lime' ? 'text-[#141517]' : 'text-white',
                brandPalette === p.key
                  ? 'ring-2 ring-offset-2 ring-offset-[#1E2022] ring-slate-900 dark:ring-white scale-110'
                  : 'opacity-85 hover:opacity-100 hover:scale-105'
              )}
            >
              {brandPalette === p.key && <CheckIcon className="h-3 w-3 stroke-[3]" />}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Color Picker + Save (Never overflows in compact sidebar or header popover!) */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#141517]/80 p-2.5 space-y-2 overflow-hidden">
        <span className="block text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
          انتخابگر رنگ دلخواه (Color Picker)
        </span>
        <div className={cn('flex items-center gap-1.5 min-w-0', compact && 'flex-wrap')}>
          <label className="relative flex h-9 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-300 dark:border-white/15 shadow-xs">
            <input
              type="color"
              aria-label="انتخاب رنگ دلخواه سیستم"
              value={/^#[0-9A-Fa-f]{6}$/.test(pickerHex) ? pickerHex : '#8c7bff'}
              onChange={(e) => handleLivePick(e.target.value)}
              className="absolute inset-0 h-14 w-14 -m-2 cursor-pointer border-0 p-0"
            />
          </label>
          <input
            type="text"
            dir="ltr"
            maxLength={7}
            value={pickerHex}
            onChange={(e) => handleLivePick(e.target.value)}
            placeholder="#8c7bff"
            className="flex-1 min-w-0 h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E2022] px-2 text-center font-mono text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#8C7BFF]"
          />
          {!compact && (
            <input
              type="text"
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              placeholder="نام دلخواه (مثلاً برند کلینیک)"
              className="flex-1 min-w-[120px] h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E2022] px-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-[#8C7BFF]"
            />
          )}
          <Button
            size="sm"
            variant="primary"
            onPress={handleSaveColor}
            className={cn('shrink-0 h-9 rounded-xl px-2.5 text-xs', compact && 'w-full')}
          >
            <PlusIcon className="h-3.5 w-3.5" />
            ذخیره رنگ
          </Button>
        </div>
      </div>

      {/* Saved User Swatches */}
      {savedCustomColors.length > 0 && (
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            رنگ‌های ذخیره‌شده شما ({savedCustomColors.length})
          </span>
          <div className="flex flex-wrap gap-1.5">
            {savedCustomColors.map((item) => {
              const active =
                brandPalette === 'custom' &&
                brandPrimaryColor.toLowerCase() === item.hex.toLowerCase()
              return (
                <div
                  key={item.id}
                  className={cn(
                    'group inline-flex items-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-bold transition-all',
                    active
                      ? 'border-slate-900 dark:border-white bg-white dark:bg-slate-900 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/60'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setPickerHex(item.hex)
                      setBrandPrimaryColor(item.hex)
                    }}
                    className="flex items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.hex }}
                    />
                    <span className="max-w-[90px] truncate text-slate-700 dark:text-slate-200">
                      {item.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedCustomColor(item.id)}
                    aria-label={`حذف رنگ ${item.name}`}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <TrashIcon className="h-3 w-3" />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
