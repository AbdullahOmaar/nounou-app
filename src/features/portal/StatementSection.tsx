import { useT } from '../../i18n'
import { fmtPeriod } from '../../i18n/format'
import { Card } from '../../components/ui/Card'
import { formatMoney } from '../../lib/format'
import * as api from './api'

export function StatementSection({ day }: { day: api.PortalChildDay }) {
  const t = useT()
  if (day.invoices.length === 0)
    return (
      <Card>
        <div className="type-section mb-1">{t('portal.statementTitle')}</div>
        <p className="type-secondary text-muted">{t('portal.noInvoices')}</p>
      </Card>
    )
  return (
    <Card>
      <div className="type-section mb-2">{t('portal.statementTitle')}</div>
      <div className="flex flex-col divide-y divide-border">
        {day.invoices.map((inv) => (
          <div key={inv.id} className="flex items-center justify-between py-2">
            <span className="type-body">{fmtPeriod(inv.period)}</span>
            <span className="type-badge text-muted">
              {formatMoney(inv.paid)} / {formatMoney(inv.total)}
            </span>
            {inv.balance > 0 ? (
              <span className="type-badge text-bad-text">
                {formatMoney(inv.balance)}
              </span>
            ) : (
              <span className="type-badge text-good-text">{t('invoices.settled')}</span>
            )}
          </div>
        ))}
      </div>
      {(day.payments ?? []).length > 0 && (
        <div className="flex flex-col gap-1 mt-2">
          <div className="type-badge text-muted">{t('portal.receiptsTitle')}</div>
          {(day.payments ?? []).map((pay) => (
            <div key={pay.id} className="flex items-center justify-between">
              <span className="type-secondary">
                {pay.receipt_no
                  ? t('invoices.receiptNo', { no: pay.receipt_no })
                  : ''}
              </span>
              <span className="type-secondary text-muted">
                {formatMoney(pay.amount)} • {pay.paid_at.slice(0, 10)}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
