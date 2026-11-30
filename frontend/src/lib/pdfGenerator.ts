import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'
import { apiClient } from './api/client'
import { formatToman } from './currency'
import { formatJalali } from './jalali'
import { toPersianDigits } from './numerals'
import type { ReceiptPrinterPayload } from '../types'

/**
 * Generates and downloads a real, high-resolution A4 Official Persian Invoice PDF (`application/pdf`)
 * using `html2canvas-pro` + `jsPDF` with local `IranYekan` typography and RTL shaping.
 */
export async function downloadInvoicePdf(invoiceId: number): Promise<void> {
  const res = await apiClient.get<ReceiptPrinterPayload>(`/invoices/${invoiceId}/receipt`)
  const r = res.data.receipt

  const container = document.createElement('div')
  container.dir = 'rtl'
  container.style.cssText = [
    'position: fixed',
    'top: -10000px',
    'left: 0',
    'width: 794px',
    'padding: 40px',
    'background: #ffffff',
    'color: #0f172a',
    "font-family: 'IranYekan', Tahoma, sans-serif",
    'box-sizing: border-box',
  ].join(';')

  const rowsHtml = r.items
    .map(
      (item, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px 12px; text-align: center; font-weight: 700;">${toPersianDigits(idx + 1)}</td>
        <td style="padding: 10px 12px; text-align: right; font-weight: 700;">${item.name}</td>
        <td style="padding: 10px 12px; text-align: center;">${toPersianDigits(item.quantity)}</td>
        <td style="padding: 10px 12px; text-align: left;">${formatToman(item.unit_price)}</td>
        <td style="padding: 10px 12px; text-align: left; font-weight: 800;">${formatToman(item.total_amount)}</td>
      </tr>
    `
    )
    .join('')

  container.innerHTML = `
    <div style="border: 2px solid #1e293b; border-radius: 18px; padding: 28px; background: #ffffff;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 18px; margin-bottom: 20px;">
        <div>
          <div style="font-size: 22px; font-weight: 900; color: #0f172a;">${r.company_name}</div>
          <div style="font-size: 12px; color: #475569; margin-top: 4px;">${r.branch_name || 'شعبه مرکزی'} • تلفن: ${toPersianDigits(r.company_phone || '')}</div>
        </div>
        <div style="text-align: left; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 10px 16px;">
          <div style="font-size: 14px; font-weight: 900; color: #1d4ed8;">صورت‌حساب رسمی فروش</div>
          <div style="font-size: 12px; color: #334155; margin-top: 4px;">شماره: ${toPersianDigits(r.invoice_number)}</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 2px;">تاریخ صدور: ${formatJalali(r.issue_date)}</div>
        </div>
      </div>

      <div style="display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 20px; font-size: 13px;">
        <div><strong>نام مشتری / خریدار:</strong> ${r.customer_name}</div>
        <div><strong>شماره تماس:</strong> ${toPersianDigits(r.customer_phone || '-')}</div>
      </div>

      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 22px;">
        <thead>
          <tr style="background: #0f172a; color: #ffffff;">
            <th style="padding: 10px 12px; text-align: center; width: 48px;">ردیف</th>
            <th style="padding: 10px 12px; text-align: right;">شرح خدمت / کالا</th>
            <th style="padding: 10px 12px; text-align: center; width: 70px;">تعداد</th>
            <th style="padding: 10px 12px; text-align: left; width: 140px;">بهای واحد</th>
            <th style="padding: 10px 12px; text-align: left; width: 150px;">مبلغ کل</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 24px;">
        <div style="font-size: 11px; color: #64748b; max-width: 340px; line-height: 1.9;">
          <div><strong>شناسه اصالت دیجیتال:</strong> ${r.qr_verification}</div>
          <div style="margin-top: 6px;">این صورت‌حساب به صورت سیستمی توسط سامانه VoiceReach OS صادر گردیده و دارای اعتبار رسمی می‌باشد.</div>
        </div>

        <div style="width: 280px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px; font-size: 12px;">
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
          <div style="display: flex; justify-content: space-between; border-top: 2px solid #cbd5e1; padding-top: 8px; font-size: 14px; color: #1d4ed8;">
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
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width

    pdf.addImage(imgData, 'PNG', 0, 8, pdfWidth, pdfHeight)
    pdf.save(`Invoice-${r.invoice_number}.pdf`)
  } finally {
    document.body.removeChild(container)
  }
}
