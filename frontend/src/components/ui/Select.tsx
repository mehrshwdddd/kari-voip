import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'

interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectEventLike {
  target: { value: string; name?: string }
}

interface SelectProps {
  value?: string | number | null
  onChange?: (event: SelectEventLike) => void
  children?: React.ReactNode
  className?: string
  disabled?: boolean
  required?: boolean
  name?: string
  id?: string
  dir?: 'rtl' | 'ltr'
  placeholder?: string
  title?: string
  style?: React.CSSProperties
  autoFocus?: boolean
  'aria-label'?: string
  [key: string]: unknown
}

function parseOptions(children: React.ReactNode, out: SelectOption[] = []): SelectOption[] {
  React.Children.forEach(children, (child) => {
    if (child === null || child === undefined || typeof child === 'boolean') return
    if (Array.isArray(child)) {
      parseOptions(child, out)
      return
    }
    if (!React.isValidElement(child)) return
    const props = child.props as { value?: unknown; disabled?: boolean; children?: React.ReactNode }
    if (child.type === 'option') {
      const label = React.Children.toArray(props.children)
        .map((part) => (typeof part === 'string' || typeof part === 'number' ? String(part) : ''))
        .join('')
        .trim()
      out.push({
        value: String(props.value ?? label),
        label: label || String(props.value ?? ''),
        disabled: Boolean(props.disabled),
      })
      return
    }
    if (child.type === React.Fragment || child.type === 'optgroup') {
      parseOptions(props.children, out)
    }
  })
  return out
}

/**
 * Custom accessible select with the same children API as a native <select>.
 * Renders a themed trigger and a portaled listbox (bottom sheet on phones) so
 * the browser's raw white select menu never appears over the dark UI.
 */
export const Select: React.FC<SelectProps> = ({
  value,
  onChange,
  children,
  className,
  disabled = false,
  required = false,
  name,
  id,
  dir,
  placeholder = 'انتخاب کنید...',
  title,
  style,
  autoFocus = false,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const generatedId = useId()
  const triggerId = id || generatedId
  const listId = `${triggerId}-listbox`
  const [open, setOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [insideDialog, setInsideDialog] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])

  const options = useMemo(() => parseOptions(children), [children])
  const currentValue =
    value === undefined || value === null
      ? options[0]?.value ?? ''
      : String(value)
  const selected = options.find((option) => option.value === currentValue)

  const updatePosition = useCallback(() => {
    if (typeof window === 'undefined') return
    const mobile = window.innerWidth < 640
    setIsMobile(mobile)
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.max(rect.width, 200)
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
    const estimatedHeight = Math.min(280, options.length * 42 + 16)
    const spaceBelow = window.innerHeight - rect.bottom
    const top =
      spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight + 12
        ? Math.max(8, rect.top - estimatedHeight - 6)
        : Math.min(rect.bottom + 6, window.innerHeight - estimatedHeight - 8)
    setCoords({ top, left, width })
  }, [options.length])

  const close = useCallback((focusTrigger = true) => {
    setOpen(false)
    if (focusTrigger) {
      window.requestAnimationFrame(() => triggerRef.current?.focus())
    }
  }, [])

  const openMenu = useCallback(() => {
    if (disabled) return
    const inDialog = Boolean(
      triggerRef.current?.closest(
        '[role="dialog"], dialog, [data-slot="modal-dialog"], [data-slot="drawer-content"]'
      )
    )
    setInsideDialog(inDialog)
    if (!inDialog) updatePosition()
    setOpen(true)
  }, [disabled, updatePosition])

  useEffect(() => {
    if (autoFocus) triggerRef.current?.focus()
  }, [autoFocus])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        close()
      }
    }
    const onReflow = () => {
      if (!insideDialog) updatePosition()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onReflow)
    window.addEventListener('scroll', onReflow, true)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onReflow)
      window.removeEventListener('scroll', onReflow, true)
    }
  }, [open, close, updatePosition, insideDialog])

  useLayoutEffect(() => {
    if (!open) return
    const selectedIndex = options.findIndex((option) => option.value === currentValue)
    const target = optionRefs.current[selectedIndex >= 0 ? selectedIndex : 0]
    target?.focus({ preventScroll: true })
  }, [open, options, currentValue])

  const selectOption = (option: SelectOption) => {
    if (option.disabled) return
    onChange?.({ target: { value: option.value, name } })
    close()
  }

  const enabledIndexes = options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0)

  const focusOption = (index: number) => {
    const target = optionRefs.current[index]
    target?.focus({ preventScroll: true })
  }

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) {
        close()
      } else {
        openMenu()
      }
    }
  }

  const onOptionKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, option: SelectOption) => {
    const currentIndex = options.indexOf(option)
    const position = enabledIndexes.indexOf(currentIndex)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusOption(enabledIndexes[(position + 1) % enabledIndexes.length] ?? 0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusOption(enabledIndexes[(position - 1 + enabledIndexes.length) % enabledIndexes.length] ?? 0)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusOption(enabledIndexes[0] ?? 0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusOption(enabledIndexes[enabledIndexes.length - 1] ?? 0)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      selectOption(option)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  const renderOptions = () => (
    <>
      {options.length === 0 && (
        <div className="px-3 py-3 text-center text-xs text-slate-400">موردی یافت نشد</div>
      )}
      {options.map((option, index) => {
        const isSelected = option.value === currentValue
        return (
          <button
            key={`${option.value}-${index}`}
            ref={(element) => {
              optionRefs.current[index] = element
            }}
            type="button"
            role="option"
            aria-selected={isSelected}
            disabled={option.disabled}
            tabIndex={-1}
            onClick={() => selectOption(option)}
            onKeyDown={(event) => onOptionKeyDown(event, option)}
            className={cn(
              'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-start text-xs font-bold outline-none transition-colors',
              'focus:bg-slate-100 dark:focus:bg-[#2A2D31]',
              isSelected
                ? 'bg-[#8C7BFF]/12 text-[#6D5CE7] dark:bg-[#8C7BFF]/20 dark:text-[#C4BAFF]'
                : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#26282B]',
              option.disabled && 'cursor-not-allowed opacity-40'
            )}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          </button>
        )
      })}
    </>
  )

  const panelBase =
    'z-[200] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/[0.1] dark:bg-[#1E2022]'

  const listbox =
    open && typeof document !== 'undefined' ? (
      insideDialog ? (
        <div
          ref={panelRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel || title || placeholder}
          className={cn(panelBase, 'absolute inset-x-0 top-full z-[120] mt-2 max-h-56')}
        >
          {renderOptions()}
        </div>
      ) : (
        createPortal(
          <div dir={dir || 'rtl'}>
            {isMobile && (
              <div
                className="fixed inset-0 z-[190] bg-slate-950/55 backdrop-blur-[2px]"
                aria-hidden="true"
                onMouseDown={() => setOpen(false)}
                onTouchStart={() => setOpen(false)}
              />
            )}
            <div
              ref={panelRef}
              id={listId}
              role="listbox"
              aria-label={ariaLabel || title || placeholder}
              style={
                isMobile
                  ? undefined
                  : { position: 'fixed', top: coords.top, left: coords.left, width: coords.width }
              }
              className={cn(
                panelBase,
                'max-h-64',
                isMobile
                  ? 'fixed inset-x-3 bottom-3 max-h-[55dvh] rounded-3xl pb-[max(0.375rem,env(safe-area-inset-bottom))]'
                  : ''
              )}
            >
              {renderOptions()}
            </div>
          </div>,
          document.body
        )
      )
    ) : null

  return (
    <>
      <div className="relative w-full min-w-0">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={ariaLabel || title}
          aria-required={required || undefined}
          title={title}
          disabled={disabled}
          onClick={() => (open ? close(false) : openMenu())}
          onKeyDown={onTriggerKeyDown}
          style={style}
          className={cn(
            'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-start text-xs font-semibold text-slate-900 outline-none transition-colors',
            'hover:border-[#8C7BFF]/60 focus:border-[#8C7BFF] focus:ring-2 focus:ring-[#8C7BFF]/25',
            'dark:border-white/[0.08] dark:bg-[#141517] dark:text-slate-100',
            'disabled:cursor-not-allowed disabled:opacity-50',
            className
          )}
        >
          <span
            dir={dir}
            className={cn('min-w-0 flex-1 truncate', !selected && 'font-normal text-slate-400')}
          >
            {selected?.label ?? placeholder}
          </span>
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
        {listbox}
      </div>
      {name && <input type="hidden" name={name} value={currentValue} {...rest} />}
    </>
  )
}
