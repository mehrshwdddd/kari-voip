import React, { useEffect, useState } from 'react'
import { Modal, Drawer } from '@heroui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { cn } from '../lib/utils'

interface ResponsiveOverlayProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'cover' | 'full'
}

/**
 * Responsive overlay with a fixed header, scrollable body and safe-area aware
 * footer so actions never get clipped on phones or short desktop windows.
 */
export const ResponsiveOverlay: React.FC<ResponsiveOverlayProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'lg',
}) => {
  const heroSize: 'xs' | 'sm' | 'md' | 'lg' | 'cover' | 'full' =
    size === 'xl' || size === '2xl' ? 'lg' : size
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    setIsMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const header = (title || description) && (
    <div className="flex items-start justify-between gap-3 text-right">
      <div className="min-w-0 flex-1 space-y-1">
        {title && (
          <h2 className="truncate text-[15px] font-black text-slate-900 dark:text-slate-50">{title}</h2>
        )}
        {description && (
          <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="بستن پنجره"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-200/80 bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  )

  if (isMobile) {
    return (
      <Drawer.Backdrop
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
        isDismissable
        variant="blur"
      >
        <Drawer.Content
          placement="bottom"
          className="max-h-[92dvh] rounded-t-[28px] border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl dark:border-white/[0.08] dark:bg-[#1B1D20]"
        >
          <Drawer.Dialog
            className="flex max-h-[92dvh] flex-col overflow-hidden outline-none"
            dir="rtl"
          >
            <div className="flex shrink-0 justify-center pb-1 pt-2.5">
              <Drawer.Handle className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            {(title || description) && (
              <div className="shrink-0 border-b border-slate-100 px-4 pb-3 pt-1 dark:border-white/[0.06]">
                {header}
              </div>
            )}
            <Drawer.Body className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-right">
              {children}
            </Drawer.Body>
            {footer && (
              <Drawer.Footer className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 dark:border-white/[0.06] dark:bg-[#1B1D20]">
                {footer}
              </Drawer.Footer>
            )}
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    )
  }

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      isDismissable
      variant="blur"
    >
      <Modal.Container size={heroSize} scroll="inside">
        <Modal.Dialog
          dir="rtl"
          className={cn(
            'flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-2xl outline-none dark:border-white/[0.08] dark:bg-[#1B1D20]',
            (size === 'xl' || size === '2xl') && 'sm:max-w-[760px]'
          )}
        >
          {(title || description) && (
            <Modal.Header className="shrink-0 border-b border-slate-100 px-5 py-4 text-right dark:border-white/[0.06]">
              {header}
            </Modal.Header>
          )}
          <Modal.Body className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 text-right">
            {children}
          </Modal.Body>
          {footer && (
            <Modal.Footer className="shrink-0 border-t border-slate-100 px-5 py-3 dark:border-white/[0.06]">
              {footer}
            </Modal.Footer>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
