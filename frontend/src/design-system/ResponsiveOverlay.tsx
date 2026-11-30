import React, { useEffect, useState } from 'react'
import { Modal, Drawer } from '@heroui/react'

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
 * Enterprise Responsive Overlay (HeroUI v3):
 * - Desktop (>=768px): HeroUI v3 Modal (centered, focus-trapped, ESC-closable)
 * - Mobile (<768px): HeroUI v3 Bottom-Sheet Drawer sliding smoothly from bottom with handle & safe-area padding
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
          className="rounded-t-3xl max-h-[90dvh] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]"
        >
          <Drawer.Dialog className="outline-none" dir="rtl">
            <Drawer.Handle />
            {(title || description) && (
              <Drawer.Header className="flex flex-col gap-1 pb-2 text-right">
                <div className="flex items-center justify-between gap-2">
                  {title && (
                    <Drawer.Heading className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      {title}
                    </Drawer.Heading>
                  )}
                  <Drawer.CloseTrigger />
                </div>
                {description && (
                  <p className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    {description}
                  </p>
                )}
              </Drawer.Header>
            )}
            <Drawer.Body className="overflow-y-auto py-3">{children}</Drawer.Body>
            {footer && (
              <Drawer.Footer className="border-t border-slate-100 dark:border-slate-800">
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
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none"
        >
          {(title || description) && (
            <Modal.Header className="flex flex-col gap-1 border-b border-slate-100 dark:border-slate-800 text-right">
              <div className="flex items-center justify-between gap-2">
                {title && (
                  <Modal.Heading className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {title}
                  </Modal.Heading>
                )}
                <Modal.CloseTrigger />
              </div>
              {description && (
                <p className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              )}
            </Modal.Header>
          )}
          <Modal.Body className="py-5">{children}</Modal.Body>
          {footer && (
            <Modal.Footer className="border-t border-slate-100 dark:border-slate-800">
              {footer}
            </Modal.Footer>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
