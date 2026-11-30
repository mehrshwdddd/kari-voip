import React from 'react'
import { ResponsiveOverlay } from '../../design-system/ResponsiveOverlay'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
  children: React.ReactNode
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
}

/**
 * Backward-compatible wrapper around HeroUI ResponsiveOverlay:
 * Renders HeroUI Modal on desktop and HeroUI Bottom-Sheet Drawer on mobile (<768px).
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'lg',
}) => {
  return (
    <ResponsiveOverlay
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size={maxWidth}
    >
      {children}
    </ResponsiveOverlay>
  )
}
