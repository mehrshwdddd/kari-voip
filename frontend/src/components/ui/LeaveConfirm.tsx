import { useEffect } from 'react'

/**
 * Browser-level unsaved-changes guard. Put it once on a page or modal form.
 */
export const LeaveConfirm: React.FC<{ dirty: boolean; message?: string }> = ({
  dirty,
  message = 'تغییرات ذخیره‌نشده دارید. مطمئن هستید که می‌خواهید خارج شوید؟',
}) => {
  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = message
      return message
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty, message])

  return null
}
