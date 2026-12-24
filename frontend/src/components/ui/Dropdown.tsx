import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface DropdownOption {
  value: string
  label: string
  description?: string
  icon?: React.ReactNode
  danger?: boolean
  disabled?: boolean
}

interface DropdownProps {
  options: DropdownOption[]
  value?: string | null
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  mode?: 'select' | 'menu'
  trigger?: React.ReactNode
  placement?: 'bottom-end' | 'bottom-start'
  className?: string
  buttonClassName?: string
  panelClassName?: string
  disabled?: boolean
  id?: string
  testId?: string
}

/**
 * Accessible dropdown used for both menus and selects.
 * - Keyboard: Enter/Space/ArrowDown opens, ArrowUp/Down/Home/End move, Enter selects, Esc closes, Tab leaves.
 * - Mobile: bottom-sheet panel with backdrop; Desktop: anchored popover.
 */
export const Dropdown: React.FC<DropdownProps> = ({
  options,
  value,
  onChange,
  placeholder = 'انتخاب کنید...',
  ariaLabel,
  mode = 'select',
  trigger,
  placement = 'bottom-end',
  className,
  buttonClassName,
  panelClassName,
  disabled = false,
  id,
  testId,
}) => {
  const generatedId = useId()
  const listId = `${id || generatedId}-listbox`
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selected = options.find((opt) => opt.value === String(value ?? ''))
  const enabledIndexes = options.map((opt, idx) => (opt.disabled ? -1 : idx)).filter((idx) => idx >= 0)

  const close = useCallback((returnFocus = true) => {
    setOpen(false)
    if (returnFocus) {
      requestAnimationFrame(() => buttonRef.current?.focus())
    }
  }, [])

  const openMenu = useCallback(() => {
    if (disabled) return
    setOpen(true)
    const selectedIdx = options.findIndex((opt) => opt.value === String(value ?? '') && !opt.disabled)
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : enabledIndexes[0] ?? 0)
  }, [disabled, enabledIndexes, options, value])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const el = itemRefs.current[activeIndex]
    el?.focus()
  }, [activeIndex, open])

  const move = (direction: 1 | -1) => {
    if (enabledIndexes.length === 0) return
    setActiveIndex((current) => {
      const position = enabledIndexes.indexOf(current)
      const nextPos = (position + direction + enabledIndexes.length) % enabledIndexes.length
      return enabledIndexes[position === -1 ? 0 : nextPos]
    })
  }

  const select = (option: DropdownOption) => {
    if (option.disabled) return
    onChange(option.value)
    close()
  }

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openMenu()
      else move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (!open) {
        event.preventDefault()
        openMenu()
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      close()
    }
  }

  const onItemKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, option: DropdownOption) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      move(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      move(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(enabledIndexes[0] ?? 0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(enabledIndexes[enabledIndexes.length - 1] ?? 0)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      select(option)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  const placementClass =
    placement === 'bottom-start'
      ? 'sm:start-0 sm:origin-top-right'
      : 'sm:end-0 sm:origin-top-left'

  return (
    <div ref={rootRef} className={cn('relative inline-block w-full sm:w-auto', className)} data-testid={testId}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        className={cn(
          mode === 'select'
            ? 'flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 text-start text-xs font-bold text-slate-900 outline-none transition-colors hover:border-[#8C7BFF]/60 focus:border-[#8C7BFF] focus:ring-2 focus:ring-[#8C7BFF]/25 dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50'
            : 'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 outline-none transition-colors hover:border-[#8C7BFF]/60 focus:border-[#8C7BFF] focus:ring-2 focus:ring-[#8C7BFF]/25 dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-200 disabled:cursor-not-allowed disabled:opacity-50',
          buttonClassName
        )}
      >
        {trigger ? (
          trigger
        ) : (
          <span className={cn('truncate', !selected && 'font-medium text-slate-400')}>
            {selected?.label ?? placeholder}
          </span>
        )}
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-[110] bg-slate-950/40 backdrop-blur-[2px] sm:hidden"
            onClick={() => close(false)}
            aria-hidden="true"
          />
          <div
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className={cn(
              'fixed inset-x-3 bottom-3 z-[120] max-h-[60vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-white/[0.08] dark:bg-[#1E2022]',
              'sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:mt-2 sm:min-w-[220px] sm:rounded-2xl',
              placementClass,
              panelClassName
            )}
          >
            {options.length === 0 && (
              <div className="px-3 py-4 text-center text-xs text-slate-400">موردی یافت نشد</div>
            )}
            {options.map((option, idx) => {
              const isSelected = mode === 'select' && String(value ?? '') === option.value
              const disabledItem = Boolean(option.disabled)
              return (
                <button
                  key={option.value || `empty-${idx}`}
                  ref={(el) => {
                    itemRefs.current[idx] = el
                  }}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  aria-disabled={disabledItem}
                  disabled={disabledItem}
                  onMouseEnter={() => !disabledItem && setActiveIndex(idx)}
                  onClick={() => select(option)}
                  onKeyDown={(event) => onItemKeyDown(event, option)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-xs font-bold outline-none transition-colors',
                    'focus:bg-slate-100 dark:focus:bg-[#26282B]',
                    option.danger
                      ? 'text-rose-600 hover:bg-rose-50 focus:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#26282B]',
                    isSelected && 'bg-[#8C7BFF]/10 text-[#6D5CE7] dark:bg-[#8C7BFF]/20 dark:text-[#C4BAFF]',
                    disabledItem && 'cursor-not-allowed opacity-40'
                  )}
                >
                  {option.icon && <span className="shrink-0">{option.icon}</span>}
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
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
