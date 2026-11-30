import { Plus, Trash2 } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import { formatMoney } from '../../../lib/format'
import type { InvoiceLineRow, InvoiceLineType, InvoiceRow } from '../../../types/database'

export function LinesSection({
  lines,
  status,
  lineTypeLabel,
  onAddLine,
  onDeleteLine,
}: {
  lines: InvoiceLineRow[]
  status: InvoiceRow['status']
  lineTypeLabel: (type: InvoiceLineType) => string
  onAddLine: () => void
  onDeleteLine: (lineId: string) => void
}) {
  const t = useT()
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="type-section">{t('common.details')}</h2>
        {status === 'issued' && (
          <Button variant="ghost" size="sm" onClick={onAddLine}>
            <Plus size={16} />
            {t('invoices.addLine')}
          </Button>
        )}
      </div>
      <Card className="flex flex-col divide-y divide-border py-1">
        {lines.map((line) => (
          <div key={line.id} className="flex items-center justify-between py-2">
            <span className="type-body">
              {line.label}
              <span className="type-badge text-muted block">
                {lineTypeLabel(line.type)}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className={line.amount < 0 ? 'text-good-text' : undefined}>
                {formatMoney(line.amount)}
              </span>
              {status === 'issued' && (
                <button
                  className="text-bad-text cursor-pointer bg-transparent border-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-lg hover:bg-bad-soft"
                  aria-label={t('common.delete')}
                  onClick={() => onDeleteLine(line.id)}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </span>
          </div>
        ))}
      </Card>
    </section>
  )
}
