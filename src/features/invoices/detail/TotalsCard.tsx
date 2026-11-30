import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import { formatMoney } from '../../../lib/format'

export function TotalsCard({
  totals,
}: {
  totals: { total: number; paid: number; balance: number; overpaid: number }
}) {
  const t = useT()
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <div className="type-badge text-muted">{t('invoices.collected')}</div>
        <div className="type-title">{formatMoney(totals.paid)}</div>
      </div>
      <div className="flex gap-2 text-center">
        <div className="flex-1 bg-soft rounded-xl py-2">
          <div className="type-badge text-muted">{t('invoices.total')}</div>
          <div className="type-section">{formatMoney(totals.total)}</div>
        </div>
        <div className="flex-1 bg-soft rounded-xl py-2">
          <div className="type-badge text-muted">{t('invoices.balance')}</div>
          <div className="type-section text-bad-text">{formatMoney(totals.balance)}</div>
        </div>
        {totals.overpaid > 0 && (
          <div className="flex-1 bg-soft rounded-xl py-2">
            <div className="type-badge text-muted">{t('invoices.overpaid')}</div>
            <div className="type-section text-ok-text">{formatMoney(totals.overpaid)}</div>
          </div>
        )}
      </div>
    </Card>
  )
}
