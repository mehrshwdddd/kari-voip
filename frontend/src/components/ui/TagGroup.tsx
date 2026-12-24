import React from 'react'
import { Check } from 'lucide-react'
import { cn } from '../../lib/utils'

interface TagGroupProps {
  options: Array<[string, string]>
  selected: string[]
  onChange: (next: string[]) => void
  ariaLabel?: string
  className?: string
}

/**
 * Selectable pill tags backed by real checkboxes (same values as a checkbox list).
 */
export const TagGroup: React.FC<TagGroupProps> = ({ options, selected, onChange, ariaLabel, className }) => {
  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value])
  }

  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex flex-wrap gap-2', className)}>
      {options.map(([value, label]) => {
        const checked = selected.includes(value)
        return (
          <label key={value} className="relative cursor-pointer">
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggle(value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                'inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-slate-100 px-4 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 peer-focus-visible:ring-2 peer-focus-visible:ring-[#8C7BFF]/50 peer-checked:bg-[#8C7BFF] peer-checked:text-white dark:bg-[#26282B] dark:text-slate-200 dark:hover:bg-[#303338]'
              )}
            >
              {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              {label}
            </span>
          </label>
        )
      })}
    </div>
  )
}
