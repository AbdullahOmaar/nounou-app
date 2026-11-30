import { Card } from '../../../components/ui/Card'
import { LoadingState } from '../../../components/ui/states'
import { useT } from '../../../i18n'
import { formatClock12 } from '../../../lib/format'
import type { ChildAttendanceItem } from '../../classday/api'

export function AttendanceTab({
  isPending,
  rows,
}: {
  isPending: boolean
  rows: ChildAttendanceItem[] | undefined
}) {
  const t = useT()
  if (isPending) return <LoadingState />
  if ((rows ?? []).length === 0)
    return <p className="type-secondary text-muted">{t('attendance.noHistory')}</p>
  return (
    <div className="flex flex-col gap-2">
      {(rows ?? []).map((a, i) => (
        <Card key={i} className="flex items-center justify-between py-3">
          <span className="type-body">{a.day_date}</span>
          <span className="type-badge text-muted">
            {a.status === 'present'
              ? `${t('attendance.present')}${a.arrived_at ? ` ${formatClock12(a.arrived_at)}` : ''}${a.picked_up_at ? ` ← ${formatClock12(a.picked_up_at)}` : ''}`
              : a.status === 'absent'
                ? t('attendance.absent')
                : a.status === 'leave'
                  ? t('attendance.leave')
                  : t('attendance.earlyLeave')}
          </span>
        </Card>
      ))}
    </div>
  )
}
