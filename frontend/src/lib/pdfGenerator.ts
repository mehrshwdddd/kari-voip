import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'
import { apiClient } from './api/client'
import { formatToman } from './currency'
import { formatJalali } from './jalali'
import { toPersianDigits } from './numerals'
import type { ReceiptPrinterPayload } from '../types'

export interface InvoicePdfSettings {
  pdf_orientation: 'portrait' | 'landscape'
  pdf_paper_size: 'a4' | 'a5'
  pdf_template: 'official_iran' | 'modern_corporate' | 'clinic_minimal'
  pdf_header_color: string
  company_logo_data?: string | null
  company_stamp_data?: string | null
  company_economic_code?: string
  company_national_id?: string
  company_registration_no?: string
  company_postal_code?: string
  company_address?: string
  footer_text?: string
  show_official_stamp?: boolean
  show_amount_in_words?: boolean
}

const DEFAULT_PDF_SETTINGS: InvoicePdfSettings = {
  pdf_orientation: 'portrait',
  pdf_paper_size: 'a4',
  pdf_template: 'official_iran',
  pdf_header_color: '#0f172a',
  show_official_stamp: true,
  show_amount_in_words: true,
  footer_text: 'با تشکر از اعتماد شما — این صورت‌حساب به صورت سیستمی صادر گردیده است.',
}

export async function fetchBillingPdfSettings(): Promise<InvoicePdfSettings> {
  try {
    const res = await apiClient.get('/module-settings/billing')
    return { ...DEFAULT_PDF_SETTINGS, ...(res.data?.data ?? {}) }
  } catch {
    return DEFAULT_PDF_SETTINGS
  }
}

/**
 * Generates an in-browser PDF Blob URL (`blob:`) using the user's saved PDF template,
 * paper size (A4/A5), orientation (portrait/landscape), company logo, official stamp,
 * and Iranian tax identity fields.
 */
export async function generateInvoicePdfBlob(
  invoiceId: number,
  overrideSettings?: Partial<InvoicePdfSettings>
): Promise<{ blobUrl: string; filename: string; settings: InvoicePdfSettings }> {
  const [receiptRes, savedSettings] = await Promise.all([
    apiClient.get<ReceiptPrinterPayload>(`/invoices/${invoiceId}/receipt`),
    fetchBillingPdfSettings(),
  ])

  const settings: InvoicePdfSettings = { ...savedSettings, ...overrideSettings }
  const r = receiptRes.data.receipt
  const isLandscape = settings.pdf_orientation === 'landscape'
  const headerColor = settings.pdf_header_color || '#0f172a'
  const renderWidth = isLandscape ? 1120 : 794

  const container = document.createElement('div')
  container.dir = 'rtl'
  container.style.cssText = [
    'position: fixed',
    'top: -10000px',
    'left: 0',
    `width: ${renderWidth}px`,
    'padding: 36px',
    'background: #ffffff',
    'color: #0f172a',
    "font-family: 'IranYekan', Tahoma, sans-serif",
    'box-sizing: border-box',
  ].join(';')

  const rowsHtml = r.items
    .map(
      (item, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 9px 10px; text-align: center; font-weight: 700;">${toPersianDigits(idx + 1)}</td>
        <td style="padding: 9px 10px; text-align: right; font-weight: 700;">${item.name}</td>
        <td style="padding: 9px 10px; text-align: center;">${toPersianDigits(item.quantity)}</td>
        <td style="padding: 9px 10px; text-align: left;">${formatToman(item.unit_price)}</td>
        <td style="padding: 9px 10px; text-align: left; font-weight: 800;">${formatToman(item.total_amount)}</td>
      </tr>
    `
    )
    .join('')

  const logoHtml = settings.company_logo_data
    ? `<img src="${settings.company_logo_data}" style="height: 58px; max-width: 140px; object-fit: contain; border-radius: 10px;" />`
    : ''

  const stampHtml =
    settings.show_official_stamp && settings.company_stamp_data
      ? `<img src="${settings.company_stamp_data}" style="height: 76px; max-width: 140px; object-fit: contain; opacity: 0.9;" />`
      : ''

  const sellerMetaHtml =
    settings.pdf_template === 'official_iran'
      ? `
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 11px;">
        <div><strong>شناسه ملی:</strong> ${toPersianDigits(settings.company_national_id || 'ثبت نشده')}</div>
        <div><strong>کد اقتصادی:</strong> ${toPersianDigits(settings.company_economic_code || 'ثبت نشده')}</div>
        <div><strong>شماره ثبت:</strong> ${toPersianDigits(settings.company_registration_no || 'ثبت نشده')}</div>
        <div style="grid-column: span 2;"><strong>نشانی:</strong> ${settings.company_address || r.branch_name || 'دفتر مرکزی'}</div>
        <div><strong>کد پستی:</strong> ${toPersianDigits(settings.company_postal_code || '-')}</div>
      </div>`
      : ''

  const titleLabel =
    settings.pdf_template === 'official_iran'
      ? 'صورت‌حساب رسمی فروش کالا و خدمات'
      : settings.pdf_template === 'clinic_minimal'
        ? 'رسید خدمات و پذیرش'
        : 'صورت‌حساب سازمانی'

  container.innerHTML = `
    <div style="border: 2px solid ${headerColor}; border-radius: 18px; padding: 26px; background: #ffffff;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 16px; gap: 16px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          ${logoHtml}
          <div>
            <div style="font-size: 20px; font-weight: 900; color: ${headerColor};">${r.company_name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px;">${r.branch_name || 'شعبه مرکزی'} • تلفن: ${toPersianDigits(r.company_phone || '')}</div>
          </div>
        </div>
        <div style="text-align: left; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px 16px;">
          <div style="font-size: 13px; font-weight: 900; color: ${headerColor};">${titleLabel}</div>
          <div style="font-size: 12px; color: #334155; margin-top: 4px;">شماره: ${toPersianDigits(r.invoice_number)}</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">تاریخ صدور: ${formatJalali(r.issue_date)}</div>
        </div>
      </div>

      ${sellerMetaHtml}

      <div style="display: flex; justify-content: space-between; background: #f1f5f9; border-radius: 10px; padding: 10px 16px; margin-bottom: 16px; font-size: 12px;">
        <div><strong>خریدار / مشتری:</strong> ${r.customer_name}</div>
        <div><strong>شماره تماس:</strong> ${toPersianDigits(r.customer_phone || '-')}</div>
      </div>

      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px;">
        <thead>
          <tr style="background: ${headerColor}; color: #ffffff;">
            <th style="padding: 9px 10px; text-align: center; width: 46px;">ردیف</th>
            <th style="padding: 9px 10px; text-align: right;">شرح خدمت / کالا</th>
            <th style="padding: 9px 10px; text-align: center; width: 65px;">تعداد</th>
            <th style="padding: 9px 10px; text-align: left; width: 135px;">بهای واحد</th>
            <th style="padding: 9px 10px; text-align: left; width: 145px;">مبلغ کل</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 20px;">
        <div style="font-size: 11px; color: #64748b; max-width: 360px; line-height: 1.9;">
          <div><strong>شناسه اصالت دیجیتال:</strong> ${r.qr_verification}</div>
          <div style="margin-top: 6px;">${settings.footer_text || ''}</div>
          ${stampHtml ? `<div style="margin-top: 10px;">${stampHtml}</div>` : ''}
        </div>

        <div style="width: 280px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px 15px; font-size: 12px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
            <span style="color: #64748b;">جمع جزء:</span>
            <strong>${formatToman(r.subtotal)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px; color: #059669;">
            <span>تخفیف:</span>
            <strong>${formatToman(r.discount_amount)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span style="color: #64748b;">مالیات و عوارض:</span>
            <strong>${formatToman(r.tax_amount)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; border-top: 2px solid #cbd5e1; padding-top: 8px; font-size: 14px; color: ${headerColor};">
            <strong>مبلغ قابل پرداخت:</strong>
            <strong>${formatToman(r.total_amount)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-top: 6px; font-size: 11px; color: #059669;">
            <span>پرداخت‌شده:</span>
            <strong>${formatToman(r.paid_amount)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: #e11d48;">
            <span>مانده حساب:</span>
            <strong>${formatToman(r.remaining_amount)}</strong>
          </div>
        </div>
      </div>
    </div>
  `

  document.body.appendChild(container)
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready
    }
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    })

    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({
      orientation: settings.pdf_orientation,
      unit: 'mm',
      format: settings.pdf_paper_size,
    })

    const pageW = pdf.internal.pageSize.getWidth()
    const pageH = pdf.internal.pageSize.getHeight()
    let imgW = pageW - 10
    let imgH = (canvas.height * imgW) / canvas.width
    if (imgH > pageH - 12) {
      imgH = pageH - 12
      imgW = (canvas.width * imgH) / canvas.height
    }
    const xOffset = (pageW - imgW) / 2
    pdf.addImage(imgData, 'PNG', xOffset, 6, imgW, imgH)

    const blob = pdf.output('blob')
    const blobUrl = URL.createObjectURL(blob)

    return {
      blobUrl,
      filename: `Invoice-${r.invoice_number}.pdf`,
      settings,
    }
  } finally {
    document.body.removeChild(container)
  }
}

export async function downloadInvoicePdf(invoiceId: number): Promise<void> {
  const { blobUrl, filename } = await generateInvoicePdfBlob(invoiceId)
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(blobUrl), 3000)
}
