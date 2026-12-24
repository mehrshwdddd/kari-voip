import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ComboboxOption {
  value: string
  label: string
  description?: string
}

interface ComboboxProps {
  options: ComboboxOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
  ariaLabel?: string
  id?: string
  creatable?: boolean
  clearable?: boolean
  disabled?: boolean
  loading?: boolean
  emptyText?: string
  className?: string
  inputClassName?: string
  testId?: string
}

/**
 * Searchable combobox: the user types inside the field itself.
 * Keyboard: ArrowDown/ArrowUp move, Enter picks, Escape closes.
 */
export const Combobox: React.FC<ComboboxProps> = ({
  options,
  value,
  onChange,
  placeholder = 'انتخاب کنید...',
  label,
  ariaLabel,
  id,
  creatable = false,
  clearable = true,
  disabled = false,
  loading = false,
  emptyText = 'موردی یافت نشد',
  className,
  inputClassName,
  testId,
}) => {
  const generatedId = useId()
  const inputId = id || generatedId
  const listId = `${inputId}-listbox`
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selected = options.find((opt) => opt.value === String(value ?? ''))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) => opt.label.toLowerCase().includes(q) || (opt.description || '').toLowerCase().includes(q)
    )
  }, [options, query])

  const trimmedQuery = query.trim()
  const canCreate =
    creatable &&
    trimmedQuery.length > 0 &&
    !options.some((opt) => opt.label.trim().toLowerCase() === trimmedQuery.toLowerCase()) &&
    trimmedQuery !== value

  const rows = filtered.length + (canCreate ? 1 : 0)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        close(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [open])

  const close = (returnFocus = true) => {
    setOpen(false)
    setQuery('')
    if (returnFocus) requestAnimationFrame(() => inputRef.current?.focus())
  }

  const openList = () => {
    if (disabled) return
    setOpen(true)
    setQuery('')
    const selectedIdx = options.findIndex((opt) => opt.value === String(value ?? ''))
    setHighlight(selectedIdx >= 0 ? selectedIdx : 0)
  }

  const pick = (nextValue: string) => {
    onChange(nextValue)
    close()
  }

  const choose = (index: number) => {
    if (index < filtered.length) {
      pick(filtered[index].value)
    } else if (canCreate) {
      pick(trimmedQuery)
    }
  }

  const move = (direction: 1 | -1) => {
    if (!open) {
      openList()
      return
    }
    if (rows === 0) return
    setHighlight((current) => (current + direction + rows) % rows)
  }

  return (
    <div className={cn('relative w-full text-right', className)} ref={rootRef} data-testid={testId}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          disabled={disabled}
          aria-label={ariaLabel || label || placeholder}
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-autocomplete="list"
          value={open ? query : selected?.label ?? value ?? ''}
          placeholder={open && selected ? selected.label : placeholder}
          onFocus={openList}
          onClick={openList}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
            setHighlight(0)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              move(1)
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              move(-1)
            } else if (event.key === 'Enter' && open) {
              event.preventDefault()
              choose(highlight)
            } else if (event.key === 'Escape' && open) {
              event.preventDefault()
              event.stopPropagation()
              close()
            } else if (event.key === 'Tab') {
              setOpen(false)
            }
          }}
          className={cn(
            'min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 pe-16 text-xs font-bold text-slate-900 outline-none transition-colors',
            'placeholder:font-medium placeholder:text-slate-400 hover:border-[#8C7BFF]/60 focus:border-[#8C7BFF] focus:ring-2 focus:ring-[#8C7BFF]/25',
            'dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100 dark:placeholder:text-slate-500',
            'disabled:cursor-not-allowed disabled:opacity-50',
            inputClassName
          )}
        />
        <div className="absolute inset-y-0 left-2.5 flex items-center gap-1">
          {clearable && value && !open && !disabled && (
            <button
              type="button"
              aria-label="پاک کردن"
              onClick={() => pick('')}
              className="grid h-6 w-6 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-[#26282B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={cn(
              'pointer-events-none h-3.5 w-3.5 text-slate-400 transition-transform',
              open && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </div>
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-[130] mt-2 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/[0.08] dark:bg-[#1E2022]"
        >
          {loading && <li className="px-3 py-3 text-center text-xs text-slate-400">در حال بارگذاری...</li>}
          {!loading &&
            filtered.map((option, index) => {
              const isSelected = option.value === String(value ?? '')
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={-1}
                    onMouseEnter={() => setHighlight(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(option.value)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-start text-xs font-bold transition-colors',
                      index === highlight
                        ? 'bg-slate-100 dark:bg-[#26282B]'
                        : 'hover:bg-slate-50 dark:hover:bg-[#26282B]',
                      isSelected && 'text-[#6D5CE7] dark:text-[#C4BAFF]'
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{option.label}</span>
                      {option.description && (
                        <span className="mt-0.5 block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          {option.description}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          {!loading && canCreate && (
            <li>
              <button
                type="button"
                role="option"
                aria-selected={false}
                tabIndex={-1}
                onMouseEnter={() => setHighlight(filtered.length)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(trimmedQuery)}
                className={cn(
                  'w-full rounded-xl px-3 py-2.5 text-start text-xs font-bold text-[#6D5CE7] dark:text-[#C4BAFF]',
                  highlight === filtered.length && 'bg-slate-100 dark:bg-[#26282B]'
                )}
              >
                افزودن گزینه جدید: «{trimmedQuery}»
              </button>
            </li>
          )}
          {!loading && rows === 0 && (
            <li className="px-3 py-3 text-center text-xs text-slate-400">{emptyText}</li>
          )}
        </ul>
      )}
    </div>
  )
}
