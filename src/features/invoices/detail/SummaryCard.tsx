import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import { fmtPeriod } from '../../../i18n/format'
import { formatMoney } from '../../../lib/format'
import type { InvoiceBalanceRow, InvoiceRow } from '../../../types/database'

export function SummaryCard({
  childName,
  invoice,
  balance,
  settled,
}: {
  childName: string
  invoice: InvoiceRow
  balance: InvoiceBalanceRow | null
  settled: boolean
}) {
  const t = useT()
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <div className="type-title">{childName}</div>
          <div className="type-secondary text-muted">
            {t('invoices.period', { period: fmtPeriod(invoice.period) })}
            {invoice.status === 'cancelled' && ` — ${t('invoices.statusCancelled')}`}
            {invoice.status === 'draft' && ` — ${t('invoices.statusDraft')}`}
          </div>
        </div>
        {settled && (
          <span className="type-badge text-ok-text bg-ok-soft rounded-full px-2 py-1">
            {t('invoices.settled')}
          </span>
        )}
      </div>
      <div className="flex flex-col divide-y divide-border mt-2">
        <div className="flex items-center justify-between py-2">
          <span className="type-secondary text-muted">{t('invoices.total')}</span>
          <span className="type-body font-semibold">{formatMoney(balance?.total ?? 0)}</span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span className="type-secondary text-muted">{t('invoices.paid')}</span>
          <span className="type-body font-semibold text-ok-text">
            {formatMoney(balance?.paid ?? 0)}
          </span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span className="type-secondary text-muted">{t('invoices.balance')}</span>
          <span
            className={`type-body font-semibold ${
              (balance?.balance ?? 0) > 0 ? 'text-bad-text' : 'text-ok-text'
            }`}
          >
            {formatMoney(balance?.balance ?? 0)}
          </span>
        </div>
      </div>
    </Card>
  )
}
