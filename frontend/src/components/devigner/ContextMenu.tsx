import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '../../lib/utils'

export interface ContextMenuItem {
  id: string
  label: string
  icon?: React.ReactNode
  danger?: boolean
  onClick: () => void
}

interface ContextMenuProps {
  children: React.ReactNode
  items: ContextMenuItem[]
  className?: string
}

/**
 * Devigner UI ContextMenu (Upgraded with React Portal so menus never clip or break table DOM).
 */
export const ContextMenu: React.FC<ContextMenuProps> = ({ children, items, className }) => {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null)

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    setPosition({ x: e.clientX, y: e.clientY })
  }

  useEffect(() => {
    if (!position) return
    const handleClose = () => setPosition(null)
    window.addEventListener('click', handleClose)
    window.addEventListener('scroll', handleClose, true)
    return () => {
      window.removeEventListener('click', handleClose)
      window.removeEventListener('scroll', handleClose, true)
    }
  }, [position])

  return (
    <div onContextMenu={handleContextMenu} className={cn('relative', className)}>
      {children}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {position && (
              <motion.div
                dir="rtl"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.14 }}
                style={{
                  position: 'fixed',
                  top: Math.min(position.y, window.innerHeight - 220),
                  left: Math.min(position.x, window.innerWidth - 210),
                  zIndex: 90,
                }}
                className="w-52 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 space-y-0.5"
              >
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.onClick()
                      setPosition(null)
                    }}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold rounded-xl transition-colors text-right cursor-pointer',
                      item.danger
                        ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  )
}
