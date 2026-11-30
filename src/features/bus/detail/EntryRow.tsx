import { Check, X } from 'lucide-react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { useT } from '../../../i18n'
import { formatClock12 } from '../../../lib/format'
import type { BusDirection } from '../../../types/database'
import type { BusListBundle } from '../api'
import type { HandoverEntry, SetEntryStatusArgs } from './types'

export function EntryRow({
  entry: e,
  direction,
  canBus,
  onSetStatus,
  onHandover,
}: {
  entry: BusListBundle['entries'][number]
  direction: BusDirection
  canBus: boolean
  onSetStatus: (args: SetEntryStatusArgs) => void
  onHandover: (entry: HandoverEntry) => void
}) {
  const t = useT()
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="flex items-center gap-2">
        <Avatar name={e.childName} />
        <span className="flex flex-col">
          <span className="type-body">{e.childName}</span>
          {e.status === 'pending' && (
            <span className="type-badge text-accent-text">{t('bus.waiting')}</span>
          )}
          {e.status === 'done' && direction === 'to_nursery' && e.done_at && (
            <span className="type-badge text-muted">
              {t('bus.boardedAt', { time: formatClock12(e.done_at) })}
            </span>
          )}
          {e.status === 'done' && direction === 'to_home' && (
            <span className="type-badge text-muted">
              {e.handed_to_doorstep
                ? t('bus.handedHome')
                : e.handedToName
                  ? `${t('bus.handedTo')} ${e.handedToName}`
                  : ''}
            </span>
          )}
        </span>
      </span>
      {canBus &&
        (e.status === 'pending' ? (
          <span className="flex gap-1.5">
            <Button
              size="sm"
              onClick={() => {
                if (direction === 'to_home') {
                  onHandover({ id: e.id, pickupPersons: e.pickupPersons })
                } else {
                  onSetStatus({ entryId: e.id, status: 'done' })
                }
              }}
            >
              <Check size={16} />
              {direction === 'to_nursery'
                ? t('bus.markBoarded')
                : t('bus.markDelivered')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              onClick={() => onSetStatus({ entryId: e.id, status: 'absent' })}
              aria-label={t('bus.markAbsent')}
            >
              <X size={16} />
            </Button>
          </span>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onSetStatus({ entryId: e.id, status: 'pending' })}
          >
            {e.status === 'done'
              ? direction === 'to_nursery'
                ? t('bus.markBoarded')
                : t('bus.markDelivered')
              : t('bus.markAbsent')}
            {' ✓'}
          </Button>
        ))}
    </div>
  )
}
