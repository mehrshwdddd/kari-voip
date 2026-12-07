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
  const { softphoneOpen, setSoftphoneOpen } = useUIStore()
  const [stage, setStage] = useState<'closed' | 'menu' | 'task' | 'done'>('closed')
  const [taskTitle, setTaskTitle] = useState('')
  const [saving, setSaving] = useState(false)

  if (softphoneOpen) return null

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
      className="fixed bottom-24 left-4 md:bottom-6 md:left-6 z-40 flex flex-col items-end gap-2"
    >
      <AnimatePresence>
        {stage === 'menu' && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className="w-60 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#1E2022]/95 backdrop-blur-xl p-2 shadow-2xl space-y-1"
          >
            <button
              type="button"
              onClick={() => setStage('task')}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#26282B] cursor-pointer transition-colors"
            >
              <ClipboardDocumentCheckIcon className="h-4 w-4 text-[#8C7BFF]" />
              <span>ثبت سریع وظیفه (Task)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('closed')
                setSoftphoneOpen(true)
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#26282B] cursor-pointer transition-colors"
            >
              <PhoneIcon className="h-4 w-4 text-[#D9FF66]" />
              <span>شماره‌گیری سریع با کیپد</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('closed')
                navigate('/appointments')
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#26282B] cursor-pointer transition-colors"
            >
              <CalendarDaysIcon className="h-4 w-4 text-[#8C7BFF]" />
              <span>ثبت نوبت جدید</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStage('closed')
                navigate('/invoices')
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#26282B] cursor-pointer transition-colors"
            >
              <DocumentTextIcon className="h-4 w-4 text-[#A78BFA]" />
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
            className="w-72 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1E2022] p-3.5 shadow-2xl space-y-2.5"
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
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#141517] px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#8C7BFF]"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-[#26282B] cursor-pointer"
              >
                بازگشت
              </button>
              <button
                type="submit"
                disabled={saving || !taskTitle.trim()}
                className="rounded-xl bg-[#8C7BFF] px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'در حال ثبت...' : 'ذخیره'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Morphing FAB (Obsidian Lavender, bottom-left — NEVER overlaps RTL sidebar) */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setStage((s) => (s === 'closed' ? 'menu' : 'closed'))}
        aria-label="اقدامات سریع"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8C7BFF] text-white shadow-[0_10px_28px_rgba(140,123,255,0.4)] hover:bg-[#7A68F5] transition-colors cursor-pointer"
      >
        {stage === 'done' ? (
          <CheckIcon className="h-6 w-6 text-[#D9FF66] stroke-[2.5]" />
        ) : (
          <IconMorph preset="plus" active={stage !== 'closed'} size={22} />
        )}
      </motion.button>
    </div>
  )
}
