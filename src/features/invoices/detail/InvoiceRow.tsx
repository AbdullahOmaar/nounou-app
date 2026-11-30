import { Avatar } from '../../../components/ui/Avatar'
import { ListRow } from '../../../components/ui/ListRow'
import { useT } from '../../../i18n'
import { formatMoney } from '../../../lib/format'
import type { InvoiceListItem } from '../api'

export function InvoiceRow({
  inv,
  onOpen,
}: {
  inv: InvoiceListItem
  onOpen: (inv: InvoiceListItem) => void
}) {
  const t = useT()
  return (
    <button
      type="button"
      className="text-start cursor-pointer bg-transparent border-0 p-0 w-full"
      onClick={() => onOpen(inv)}
    >
      <ListRow
        leading={<Avatar name={inv.childName} />}
        title={inv.childName}
        secondary={`${t('invoices.total')} ${formatMoney(inv.total)}`}
        trailing={
          inv.status === 'cancelled' ? (
            <span className="type-badge text-muted">{t('invoices.statusCancelled')}</span>
          ) : inv.balance < 0 ? (
            <span className="type-badge text-ok-text bg-ok-soft rounded-full px-2 py-1">
              {t('invoices.overpaidBadge', { amount: formatMoney(-inv.balance) })}
            </span>
          ) : inv.balance === 0 ? (
            <span className="type-badge text-ok-text">{t('invoices.settled')}</span>
          ) : (
            <span className="type-badge text-bad-text bg-bad-soft rounded-full px-2 py-1">
              {formatMoney(inv.balance)}
            </span>
          )
        }
      />
    </button>
  )
}
