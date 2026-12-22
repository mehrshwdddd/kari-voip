import React from 'react'
import { Navigate } from 'react-router-dom'
import { ShieldExclamationIcon } from '@heroicons/react/24/outline'
import { Button, Card } from '@heroui/react'
import { useAuthStore } from '../../stores/authStore'

interface RoleGuardProps {
  roles?: string[]
  permissions?: string[]
  children: React.ReactNode
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ roles = [], permissions = [], children }) => {
  const { isAuthenticated, user, hasPermission } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  const userRoles = user?.roles ?? []
  const roleAllowed = roles.some((r) => userRoles.includes(r))
  const permissionAllowed = permissions.some((p) => hasPermission(p))
  const allowed = (roles.length > 0 && roleAllowed) || (permissions.length > 0 && permissionAllowed)

  if (!allowed) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4" dir="rtl">
        <Card className="max-w-md w-full border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900">
          <Card.Content className="p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
              <ShieldExclamationIcon className="h-6 w-6" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              عدم دسترسی به این بخش
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
              نقش کاربری شما مجوز مشاهده یا تغییر تنظیمات این صفحه را ندارد. در صورت نیاز با مدیر ارشد سیستم تماس بگیرید.
            </p>
            <Button variant="primary" onPress={() => window.history.back()}>
              بازگشت به صفحه قبل
            </Button>
          </Card.Content>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
