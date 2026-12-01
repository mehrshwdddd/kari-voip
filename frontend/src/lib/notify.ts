import { Toast } from '@heroui/react'

/**
 * Global HeroUI v3 Toast helper (accessible, stacked, RTL-aware).
 */
export const notify = {
  success: (title: string, description?: string) =>
    Toast.toast.success(title, description ? { description } : undefined),
  error: (title: string, description?: string) =>
    Toast.toast.danger(title, description ? { description } : undefined),
  info: (title: string, description?: string) =>
    Toast.toast.info(title, description ? { description } : undefined),
  warning: (title: string, description?: string) =>
    Toast.toast.warning(title, description ? { description } : undefined),
}
