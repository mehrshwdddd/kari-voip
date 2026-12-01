import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '../../lib/utils'

export type MorphPreset = 'menu' | 'play' | 'plus' | 'copy' | 'theme' | 'bell'

interface IconMorphProps {
  preset: MorphPreset
  active: boolean
  className?: string
  size?: number
}

const SPRING = { type: 'spring' as const, stiffness: 420, damping: 28 }

/**
 * UIArc-inspired IconMorph (RTL-safe, Framer Motion SVG path/transform morphing).
 */
export const IconMorph: React.FC<IconMorphProps> = ({
  preset,
  active,
  className,
  size = 20,
}) => {
  if (preset === 'menu') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cn('shrink-0', className)}>
        <motion.path
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          animate={active ? { d: 'M6 6L18 18' } : { d: 'M4 7H20' }}
          transition={SPRING}
        />
        <motion.path
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          d="M4 12H20"
          animate={{ opacity: active ? 0 : 1, scaleX: active ? 0.3 : 1 }}
          transition={SPRING}
        />
        <motion.path
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          animate={active ? { d: 'M18 6L6 18' } : { d: 'M4 17H20' }}
          transition={SPRING}
        />
      </svg>
    )
  }

  if (preset === 'bell') {
    return (
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={cn('shrink-0', className)}
        animate={active ? { rotate: [0, -14, 12, -8, 4, 0] } : { rotate: 0 }}
        transition={{ duration: 0.65 }}
      >
        <path
          d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>
    )
  }

  if (preset === 'theme') {
    return (
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={cn('shrink-0', className)}
        animate={{ rotate: active ? 180 : 0 }}
        transition={SPRING}
      >
        {active ? (
          <path
            d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </motion.svg>
    )
  }

  if (preset === 'plus') {
    return (
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={cn('shrink-0', className)}
        animate={{ rotate: active ? 45 : 0 }}
        transition={SPRING}
      >
        <path
          d="M12 5V19M5 12H19"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </motion.svg>
    )
  }

  if (preset === 'copy') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cn('shrink-0', className)}>
        {active ? (
          <motion.path
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={SPRING}
            d="M5 13l4 4L19 7"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    )
  }

  // play <-> pause
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={cn('shrink-0', className)}>
      {active ? (
        <>
          <rect x="6" y="5" width="4" height="14" rx="1.5" />
          <rect x="14" y="5" width="4" height="14" rx="1.5" />
        </>
      ) : (
        <path d="M8 5.14v14l11-7-11-7z" />
      )}
    </svg>
  )
}
