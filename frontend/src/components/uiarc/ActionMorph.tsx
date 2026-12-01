import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ClipboardDocumentCheckIcon,
  PhoneIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  CheckIcon,
} from '@heroicons/react/24/outline'
import { IconMorph } from './IconMorph'
import { apiClient } from '../../lib/api/client'
import { useUIStore } from '../../stores/uiStore'
import { notify } from '../../lib/notify'

/**
 * 100% RTL-native ActionMorph Floating Button (inspired by UIArc action-morph):
 * - Sits cleanly at bottom-right (RTL inline-start) above mobile dock
 * - Morphs into Quick Action Menu -> Inline Quick Task Composer -> Checkmark Confirmation
 */
export const ActionMorph: React.FC = () => {
  const navigate = useNavigate()
  const { setSoftphoneOpen } = useUIStore()
  const [stage, setStage] = useState<'closed' | 'menu' | 'task' | 'done'>('closed')
  const [taskTitle, setTaskTitle] = useState('')
  const [saving, setSaving] = useState(false)

  const handleQuickTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim() || saving) return
    setSaving(true)
    try {
      await apiClient.post('/tasks', {
        title: taskTitle.trim(),
        priority: 'medium',
        status: 'todo',
      })
      setTaskTitle('')
      setStage('done')
      notify.success('وظیفه سریع ثبت شد')
      setTimeout(() => setStage('closed'), 1400)
    } catch {
      notify.error('خطا در ثبت وظیفه سریع')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      dir="rtl"
      className="fixed bottom-24 right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-start gap-2"
    >
      <AnimatePresence>
        {stage === 'menu' && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className="w-60 rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-2 shadow-2xl space-y-1"
          >
            <button
              type="button"
              onClick={() => setStage('task')}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ClipboardDocumentCheckIcon className="h-4 w-4 text-blue-600" />
              <span>ثبت سریع وظیفه (Task)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('closed')
                setSoftphoneOpen(true)
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <PhoneIcon className="h-4 w-4 text-emerald-600" />
              <span>شماره‌گیری سریع با کیپد</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('closed')
                navigate('/appointments')
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <CalendarDaysIcon className="h-4 w-4 text-amber-500" />
              <span>ثبت نوبت جدید</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('closed')
                navigate('/invoices')
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <DocumentTextIcon className="h-4 w-4 text-violet-500" />
              <span>صدور فاکتور رسمی</span>
            </button>
          </motion.div>
        )}

        {stage === 'task' && (
          <motion.form
            onSubmit={handleQuickTask}
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            className="w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-2xl space-y-2.5"
          >
            <div className="text-xs font-extrabold text-slate-900 dark:text-white">
              ثبت آنی وظیفه پیگیری
            </div>
            <input
              autoFocus
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="عنوان وظیفه را بنویسید..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                بازگشت
              </button>
              <button
                type="submit"
                disabled={saving || !taskTitle.trim()}
                className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'در حال ثبت...' : 'ذخیره'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Morphing FAB */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => setStage((s) => (s === 'closed' ? 'menu' : 'closed'))}
        aria-label="اقدامات سریع"
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-600/30 hover:bg-blue-700 transition-colors cursor-pointer"
      >
        {stage === 'done' ? (
          <CheckIcon className="h-6 w-6 text-emerald-200 stroke-[2.5]" />
        ) : (
          <IconMorph preset="plus" active={stage !== 'closed'} size={22} />
        )}
      </motion.button>
    </div>
  )
}
