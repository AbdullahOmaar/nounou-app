import { Plus, Printer, RotateCcw } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import type { NurseryResolution } from '../../../hooks/useCurrentNursery'
import { useT } from '../../../i18n'
import { formatDateTimeAr, formatMoney } from '../../../lib/format'
import { openPrintDocument } from '../../../lib/printDoc'
import type { InvoiceRow, PaymentRow } from '../../../types/database'

export function PaymentsSection({
  payments,
  childName,
  invoice,
  methodLabel,
  nursery,
  onRecordPayment,
  onReverse,
  onPrintError,
}: {
  payments: PaymentRow[]
  childName: string
  invoice: InvoiceRow
  methodLabel: (p: PaymentRow) => string
  nursery: NurseryResolution
  onRecordPayment: () => void
  onReverse: (p: PaymentRow) => void
  onPrintError: () => void
}) {
  const t = useT()

  function handlePrint(p: PaymentRow) {
    if (nursery.status !== 'ready') return
    const opened = openPrintDocument({
      nurseryName: nursery.nursery.name,
      logoUrl: nursery.nursery.logo_url,
      brandColor: nursery.nursery.brand_color,
      title: t('invoices.receiptTitle'),
      sections: [
        {
          type: 'kv',
          rows: [
            { label: t('invoices.receiptNoLabel'), value: String(p.receipt_no ?? 0) },
            { label: t('invoices.receiptChild'), value: childName },
            { label: t('finance.amountPlain'), value: formatMoney(p.amount) },
            { label: t('invoices.receiptMethod'), value: methodLabel(p) },
            { label: t('invoices.receiptDate'), value: formatDateTimeAr(p.paid_at) },
            { label: t('invoices.receiptPeriod'), value: invoice.period },
          ],
        },
      ],
      footerNote: t('pub.poweredBy'),
    })
    if (!opened) onPrintError()
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="type-section">{t('invoices.childPayments', { name: childName })}</h2>
        {invoice.status === 'issued' && (
          <Button variant="ghost" size="sm" onClick={onRecordPayment}>
            <Plus size={16} />
            {t('invoices.recordPayment')}
          </Button>
        )}
      </div>
      {payments.length === 0 ? (
        <p className="type-secondary text-muted">{t('invoices.noPayments')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {payments.map((p) => (
            <Card key={p.id} className="flex items-center justify-between py-3">
              <div>
                <div className="type-body">
                  {formatMoney(p.amount)} — {methodLabel(p)}
                  {p.receipt_no
                    ? ` • ${t('invoices.receiptNo', { no: p.receipt_no })}`
                    : ''}
                </div>
                <div className="type-badge text-muted">
                  {formatDateTimeAr(p.paid_at)}
                  {p.proof_status === 'pending' && ` • ${t('common.pendingReview')}`}
                  {p.reversed_by_id && ` • ${t('invoices.reversedBadge')}`}
                  {p.reverses_id && ` • ${t('invoices.reversesBadge', { no: '' })}`}
                </div>
              </div>
              <span className="flex">
              {p.receipt_no != null && p.proof_status !== 'pending' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePrint(p)}
                  aria-label={t('invoices.printReceipt')}
                >
                  <Printer size={16} />
                </Button>
              )}
              {!p.reversed_by_id && !p.reverses_id && p.proof_status !== 'pending' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onReverse(p)}
                  aria-label={t('invoices.reversePayment')}
                >
                  <RotateCcw size={16} />
                </Button>
              )}
              </span>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
