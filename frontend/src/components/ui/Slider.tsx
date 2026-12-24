import React from 'react'
import { cn } from '../../lib/utils'

interface SliderProps {
  label?: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
  formatValue?: (value: number) => string
  className?: string
  id?: string
}

export const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min = 0,
  max = 10,
  step = 1,
  onChange,
  formatValue,
  className,
  id,
}) => {
  const display = formatValue ? formatValue(value) : value.toLocaleString('fa-IR')
  return (
    <div className={cn('rounded-2xl bg-slate-50 px-4 py-3 dark:bg-[#26282B]', className)}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="flex items-center gap-4">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          dir="ltr"
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-2 w-full cursor-pointer accent-[#8C7BFF]"
        />
        <span className="grid min-w-11 shrink-0 place-items-center rounded-full bg-[#8C7BFF]/12 px-3 py-1 text-xs font-black tabular-nums text-[#6D5CE7] dark:text-[#C4BAFF]">
          {display}
        </span>
      </div>
      <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400" dir="ltr">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  )
}
