import React, { useEffect, useState } from 'react'
import { Button, Chip } from '@heroui/react'
import {
  ArrowDownTrayIcon,
  PrinterIcon,
  Cog6ToothIcon,
  EyeIcon,
} from '@heroicons/react/24/outline'
import { ResponsiveOverlay } from '../../design-system/ResponsiveOverlay'
import { generateInvoicePdfBlob, type InvoicePdfSettings } from '../../lib/pdfGenerator'
import { InvoicePdfSettingsStudio } from './InvoicePdfSettingsStudio'

interface InvoicePdfPreviewModalProps {
  invoiceId: number | null
  isOpen: boolean
  onClose: () => void
}

/**
 * In-Browser Interactive PDF Preview Viewer:
 * Always renders the generated PDF inside the browser FIRST so the user can inspect,
 * customize template/orientation/logo, print, or explicitly click "دانلود فایل PDF".
 */
export const InvoicePdfPreviewModal: React.FC<InvoicePdfPreviewModalProps> = ({
  invoiceId,
  isOpen,
  onClose,
}) => {
  const [mode, setMode] = useState<'preview' | 'settings'>('preview')
  const [loading, setLoading] = useState(false)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [filename, setFilename] = useState('Invoice.pdf')
  const [meta, setMeta] = useState<InvoicePdfSettings | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    if (!isOpen || !invoiceId) return
    let active = true
    let currentUrl: string | null = null

    setLoading(true)
    generateInvoicePdfBlob(invoiceId)
      .then((result) => {
        if (!active) {
          URL.revokeObjectURL(result.blobUrl)
          return
        }
        currentUrl = result.blobUrl
        setBlobUrl(result.blobUrl)
        setFilename(result.filename)
        setMeta(result.settings)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      if (currentUrl) URL.revokeObjectURL(currentUrl)
    }
  }, [isOpen, invoiceId, refreshTick])

  const handleDownload = () => {
    if (!blobUrl) return
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <ResponsiveOverlay
      isOpen={isOpen}
      onClose={onClose}
      size="full"
      title={mode === 'preview' ? 'پیش‌نمایش زنده فایل PDF فاکتور' : 'تنظیمات شخصی‌سازی قالب و هویت PDF'}
      description={
        mode === 'preview'
          ? 'ابتدا فاکتور را در مرورگر بررسی کنید و سپس در صورت تایید دانلود یا چاپ نمایید.'
          : 'جهت صفحه، سایز برگه، لوگوی شرکت، مهر دیجیتال و مشخصات رسمی فروشنده را تنظیم کنید.'
      }
      footer={
        <div className="flex flex-wrap w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={mode === 'settings' ? 'primary' : 'secondary'}
              onPress={() => setMode((m) => (m === 'preview' ? 'settings' : 'preview'))}
            >
              {mode === 'preview' ? (
                <>
                  <Cog6ToothIcon className="h-4 w-4" />
                  تنظیمات قالب و لوگو
                </>
              ) : (
                <>
                  <EyeIcon className="h-4 w-4" />
                  بازگشت به پیش‌نمایش PDF
                </>
              )}
            </Button>
            {meta && (
              <Chip size="sm" variant="soft" color="accent">
                {meta.pdf_paper_size.toUpperCase()} • {meta.pdf_orientation === 'landscape' ? 'افقی' : 'عمودی'}
              </Chip>
            )}
          </div>

          <div className="flex items-center gap-2">
            {blobUrl && mode === 'preview' && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => window.open(blobUrl, '_blank')}
                >
                  <PrinterIcon className="h-4 w-4" />
                  باز کردن در تب جدید / چاپ
                </Button>
                <Button size="sm" variant="primary" onPress={handleDownload}>
                  <ArrowDownTrayIcon className="h-4 w-4" />
                  دانلود فایل PDF
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      {mode === 'settings' ? (
        <InvoicePdfSettingsStudio
          onSaved={() => {
            setMode('preview')
            setRefreshTick((t) => t + 1)
          }}
        />
      ) : loading ? (
        <div className="flex h-[58vh] items-center justify-center text-xs font-bold text-slate-400">
          در حال رندر پیش‌نمایش رسمی PDF...
        </div>
      ) : blobUrl ? (
        <iframe
          title="پیش‌نمایش PDF فاکتور"
          src={blobUrl}
          className="h-[62vh] w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100"
        />
      ) : (
        <div className="flex h-48 items-center justify-center text-xs text-rose-500">
          خطا در تولید پیش‌نمایش PDF.
        </div>
      )}
    </ResponsiveOverlay>
  )
}
