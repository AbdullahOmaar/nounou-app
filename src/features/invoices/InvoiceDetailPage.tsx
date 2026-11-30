import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { Button } from '../../components/ui/Button'
import { ConfirmSheet } from '../../components/ui/ConfirmSheet'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useT } from '../../i18n'
import { useToast } from '../../components/ui/toast'
import type { InvoiceLineType, PaymentRow } from '../../types/database'
import { useInvoice, useInvoiceMutations } from './hooks'
import { RecordPaymentSheet } from './RecordPaymentSheet'
import { AddLineSheet } from './detail/AddLineSheet'
import { LinesSection } from './detail/LinesSection'
import { PaymentsSection } from './detail/PaymentsSection'
import { SummaryCard } from './detail/SummaryCard'

export function InvoiceDetailPage() {
  const t = useT()
  const showToast = useToast()
  const { invoiceId } = useParams()
  const nurseryRes = useCurrentNursery()
  const bundle = useInvoice(invoiceId)
  const mutations = useInvoiceMutations()
  const [payOpen, setPayOpen] = useState(false)
  const [lineOpen, setLineOpen] = useState(false)
  const [lineType, setLineType] = useState<InvoiceLineType>('extra')
  const [lineLabel, setLineLabel] = useState('')
  const [lineAmount, setLineAmount] = useState('')
  const [reverseTarget, setReverseTarget] = useState<PaymentRow | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)

  if (bundle.isPending) return <LoadingState />
  if (bundle.isError || !bundle.data)
    return (
      <ErrorState
        message={t('common.errorGeneric')}
        onRetry={() => void bundle.refetch()}
      />
    )
  const { invoice, lines, payments, balance, childName } = bundle.data
  const settled = (balance?.balance ?? 0) <= 0 && invoice.status === 'issued'
  // حارس إلغاء الفاتورة (3A-363): دفعة حيّة (فعّالة أو معلّقة، غير معكوسة
  // وليست سطر عكس) تمنع الإلغاء — نفس قاعدة مشغّل القاعدة في هجرة 0013
  const hasBlockingPayments = payments.some(
    (p) =>
      !p.reversed_by_id && !p.reverses_id && p.proof_status !== 'rejected',
  )

  const lineTypeLabel = (type: InvoiceLineType): string =>
    type === 'base'
      ? t('invoices.lineTypeBase')
      : type === 'discount'
        ? t('invoices.lineTypeDiscount')
        : type === 'adjustment'
          ? t('invoices.lineTypeAdjustment')
          : type === 'bus'
            ? t('invoices.lineTypeBus')
            : t('invoices.lineTypeExtra')

  const methodLabel = (p: PaymentRow): string =>
    p.method === 'cash'
      ? t('invoices.methodCash')
      : p.method === 'vodafone_cash'
        ? t('invoices.methodVodafone')
        : p.method === 'instapay'
          ? t('invoices.methodInstapay')
          : t('invoices.methodBank')

  async function handleAddLine() {
    const amount = parseFloat(lineAmount)
    if (!lineLabel.trim() || Number.isNaN(amount)) return
    await mutations.addLine.mutateAsync({
      invoiceId: invoice.id,
      line: {
        type: lineType,
        label: lineLabel.trim(),
        amount: lineType === 'discount' ? -Math.abs(amount) : amount,
      },
    })
    setLineLabel('')
    setLineAmount('')
    setLineOpen(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <SummaryCard
        childName={childName}
        invoice={invoice}
        balance={balance}
        settled={settled}
      />

      <LinesSection
        lines={lines}
        status={invoice.status}
        lineTypeLabel={lineTypeLabel}
        onAddLine={() => setLineOpen(true)}
        onDeleteLine={(lineId) => void mutations.deleteLine.mutateAsync(lineId)}
      />

      <PaymentsSection
        payments={payments}
        childName={childName}
        invoice={invoice}
        methodLabel={methodLabel}
        nursery={nurseryRes}
        onRecordPayment={() => setPayOpen(true)}
        onReverse={(p) => setReverseTarget(p)}
        onPrintError={() => showToast(t('common.errorGeneric'), 'error')}
      />

      {invoice.status !== 'cancelled' &&
        (hasBlockingPayments ? (
          <p className="type-secondary text-muted">
            {t('invoices.cancelBlockedHasPayments')}
          </p>
        ) : (
          <Button variant="ghost" onClick={() => setCancelOpen(true)}>
            {t('invoices.cancelInvoice')}
          </Button>
        ))}

      <RecordPaymentSheet
        open={payOpen}
        onClose={() => setPayOpen(false)}
        childId={invoice.child_id}
        invoiceId={invoice.id}
        suggestedAmount={balance?.balance ?? undefined}
      />

      <AddLineSheet
        open={lineOpen}
        onClose={() => setLineOpen(false)}
        lineType={lineType}
        lineLabel={lineLabel}
        lineAmount={lineAmount}
        setLineType={setLineType}
        setLineLabel={setLineLabel}
        setLineAmount={setLineAmount}
        lineTypeLabel={lineTypeLabel}
        onSave={handleAddLine}
        savePending={mutations.addLine.isPending}
      />

      <ConfirmSheet
        open={Boolean(reverseTarget)}
        onClose={() => setReverseTarget(null)}
        title={t('invoices.reversePayment')}
        body={t('invoices.reverseConfirm')}
        confirmLabel={t('invoices.reversePayment')}
        danger
        onConfirm={async () => {
          if (reverseTarget) await mutations.reversePayment.mutateAsync(reverseTarget)
          setReverseTarget(null)
        }}
      />
      <ConfirmSheet
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={t('invoices.cancelInvoice')}
        body={t('common.dangerConfirmTitle')}
        confirmLabel={t('invoices.cancelInvoice')}
        danger
        onConfirm={async () => {
          try {
            await mutations.cancel.mutateAsync(invoice.id)
            setCancelOpen(false)
          } catch (e) {
            // حارس 0013-V1: فاتورة فيها دفعة فعّالة لا تُلغى — الرسالة
            // الصريحة بدل خطأ عام (سلامة مال V1، مهمة 1.7)
            showToast(
              String(e).includes('invoice_has_payments')
                ? t('invoices.cancelHasPayments')
                : t('common.errorGeneric'),
              'error',
            )
          }
        }}
      />
    </div>
  )
}
