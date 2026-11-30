import { Check, Clock, Home, Undo2, X } from 'lucide-react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import { formatClock12 } from '../../../lib/format'
import type { DayChild } from '../api'

export function ChildCard({
  d,
  canAttend,
  onArrived,
  onMarkStatus,
  onPickup,
  onUndo,
}: {
  d: DayChild
  canAttend: boolean
  onArrived: (d: DayChild) => void
  onMarkStatus: (d: DayChild, status: 'absent' | 'leave') => void
  onPickup: (d: DayChild) => void
  onUndo: (d: DayChild) => void
}) {
  const t = useT()
  const att = d.attendance
  const picked = Boolean(att?.picked_up_at)
  return (
    <Card className="flex flex-col gap-2 py-3">
      <div className="flex items-center gap-2 min-h-[56px]">
        <Avatar name={d.child.full_name} />
        <div className="min-w-0">
          <div className="type-body truncate">{d.child.full_name}</div>
          <div className="type-badge text-muted">
            {!att
              ? t('attendance.notYetArrived')
              : att.status === 'absent'
                ? t('attendance.absent')
                : att.status === 'leave'
                  ? t('attendance.leave')
                  : picked
                    ? t('attendance.pickedUpAt', {
                        time: formatClock12(att.picked_up_at!),
                      })
                    : t('attendance.arrivedAt', {
                        time: formatClock12(att.arrived_at ?? ''),
                      })}
          </div>
        </div>
      </div>
      {canAttend && !picked && (
        <div className="flex gap-1.5">
          {!att || att.status !== 'present' ? (
            <>
              <Button className="flex-1" onClick={() => onArrived(d)}>
                <Check size={16} />
                {t('attendance.markArrived')}
              </Button>
              <Button
                variant="soft"
                onClick={() => onMarkStatus(d, 'absent')}
                aria-label={t('attendance.markAbsent')}
              >
                <X size={16} />
                {t('attendance.markAbsent')}
              </Button>
            </>
          ) : (
            <Button
              variant="soft"
              className="flex-1"
              onClick={() => onPickup(d)}
            >
              <Home size={16} />
              {t('attendance.pickUp')}
            </Button>
          )}
          {att && (
            <Button
              variant="ghost"
              onClick={() => onUndo(d)}
              aria-label={t('attendance.undo')}
            >
              <Undo2 size={16} />
            </Button>
          )}
        </div>
      )}
      {picked && (
        <div className="flex items-center gap-1 type-badge text-good-text">
          <Clock size={14} />
          {t('attendance.pickedUp')}
        </div>
      )}
    </Card>
  )
}
