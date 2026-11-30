import { Copy, MessageCircle, OctagonX } from 'lucide-react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { ListRow } from '../../../components/ui/ListRow'
import { useT } from '../../../i18n'
import { formatMoney, waLinkWithText } from '../../../lib/format'
import type { OverdueItem } from '../api'

export function OverdueSection({
  items,
  reminding,
  onRemindAll,
  onStopReminding,
  onCopyOverdue,
  reminderText,
}: {
  items: OverdueItem[]
  reminding: boolean
  onRemindAll: () => Promise<void>
  onStopReminding: () => void
  onCopyOverdue: () => void
  reminderText: (item: OverdueItem) => string
}) {
  const t = useT()
  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="type-section">{t('invoices.overdueTitle')}</h2>
        <span className="flex items-center gap-1">
          <Button variant="ghost" size="sm" disabled={reminding} onClick={onRemindAll}>
            <MessageCircle size={16} />
            {t('invoices.remindAll')}
          </Button>
          {reminding && (
            <Button variant="ghost" size="sm" onClick={onStopReminding}>
              <OctagonX size={16} />
              {t('common.stop')}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onCopyOverdue}>
            <Copy size={16} />
            {t('invoices.copyOverdue')}
          </Button>
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const wa = waLinkWithText(item.guardianPhone, reminderText(item))
          return (
            <ListRow
              key={item.childId}
              leading={<Avatar name={item.childName} />}
              title={item.childName}
              secondary={t('invoices.overdueDays', { date: item.oldestPeriod })}
              trailing={
                <span className="flex items-center gap-2">
                  <span className="type-badge text-bad-text">
                    {formatMoney(item.balance)}
                  </span>
                  {wa && (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-good-soft text-good-text flex items-center justify-center"
                      aria-label={t('invoices.sendReminder')}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MessageCircle size={18} />
                    </a>
                  )}
                </span>
              }
            />
          )
        })}
      </div>
    </section>
  )
}
