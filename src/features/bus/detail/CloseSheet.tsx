import { Check, X } from 'lucide-react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { BusDirection } from '../../../types/database'
import type { BusListBundle } from '../api'
import type { SetEntryStatusArgs } from './types'

export function CloseSheet({
  open,
  onClose,
  entries,
  direction,
  onSetStatus,
  isPending,
  listId,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  entries: BusListBundle['entries']
  direction: BusDirection
  onSetStatus: (args: SetEntryStatusArgs) => void
  isPending: boolean
  listId: string | undefined
  onConfirm: (listId: string, summary: string) => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        entries.some((e) => e.status === 'pending')
          ? t('bus.closePendingTitle')
          : t('bus.closeTrip')
      }
      footer={
        entries.some((e) => e.status === 'pending') ? undefined : (
          <Button
            full
            disabled={isPending || !listId}
            onClick={() =>
              onConfirm(
                listId!,
                t('bus.closeSummary', {
                  done: entries.filter((e) => e.status === 'done').length,
                  absent: entries.filter((e) => e.status === 'absent').length,
                  total: entries.length,
                }),
              )
            }
          >
            {t('bus.closeTripConfirm')}
          </Button>
        )
      }
    >
      {entries.some((e) => e.status === 'pending') ? (
        <div className="flex flex-col gap-2">
          <p className="type-secondary text-muted">{t('bus.closePendingBody')}</p>
          {entries
            .filter((e) => e.status === 'pending')
            .map((e) => (
              <Card key={e.id} className="flex items-center justify-between py-3">
                <span className="flex items-center gap-2">
                  <Avatar name={e.childName} />
                  <span className="type-body">{e.childName}</span>
                </span>
                <span className="flex gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => onSetStatus({ entryId: e.id, status: 'done' })}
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
              </Card>
            ))}
        </div>
      ) : (
        <p className="type-body">
          {t('bus.closeSummary', {
            done: entries.filter((e) => e.status === 'done').length,
            absent: entries.filter((e) => e.status === 'absent').length,
            total: entries.length,
          })}
        </p>
      )}
    </Sheet>
  )
}
