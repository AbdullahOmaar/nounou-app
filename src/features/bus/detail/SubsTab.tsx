import { Plus, X } from 'lucide-react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import { formatMoney } from '../../../lib/format'
import type { BusSubscriptionRow } from '../../../types/database'

export function SubsTab({
  subs,
  canBus,
  onAdd,
  onDelete,
}: {
  subs: (BusSubscriptionRow & { childName: string })[] | undefined
  canBus: boolean
  onAdd: () => void
  onDelete: (id: string) => void
}) {
  const t = useT()
  return (
    <>
      {canBus && (
        <Button variant="soft" onClick={onAdd}>
          <Plus size={16} />
          {t('bus.addSubscriber')}
        </Button>
      )}
      <div className="flex flex-col gap-2">
        {(subs ?? []).map((s) => (
          <Card key={s.id} className="flex items-center justify-between py-3">
            <span className="flex items-center gap-2">
              <Avatar name={s.childName} />
              <span className="type-body">{s.childName}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="type-badge text-muted">
                {formatMoney(s.monthly_fee)} / {t('bus.monthlyFee')}
              </span>
              {canBus && (
                <Button size="sm" variant="ghost" onClick={() => onDelete(s.id)}>
                  <X size={16} />
                </Button>
              )}
            </span>
          </Card>
        ))}
      </div>
    </>
  )
}
