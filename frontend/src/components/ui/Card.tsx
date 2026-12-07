import React from 'react'
import { cn } from '../../lib/utils'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean
}

export const Card: React.FC<CardProps> = ({ className, hoverable = false, children, ...props }) => {
  return (
    <div
      className={cn(
        'rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/[0.07] dark:bg-[#1E2022] transition-colors',
        hoverable && 'transition-all duration-200 hover:shadow-md hover:border-[#8C7BFF]/40 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
