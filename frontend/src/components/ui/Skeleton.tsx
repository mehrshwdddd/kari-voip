import React from 'react'
import { cn } from '../../lib/utils'

interface SkeletonProps {
  className?: string
}

export const Skeleton: React.FC<SkeletonProps> = ({ className }) => (
  <div className={cn('animate-pulse rounded-2xl bg-slate-200/80 dark:bg-[#26282B]', className)} aria-hidden="true" />
)
