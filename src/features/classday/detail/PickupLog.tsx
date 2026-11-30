import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import type { DayChild } from '../api'

export function PickupLog({ list }: { list: DayChild[] }) {
  const t = useT()
  const picked = list.filter((d) => d.attendance?.picked_up_at)
  if (picked.length === 0) return null
  return (
    <Card className="flex flex-col gap-2">
      <h2 className="type-section">{t('attendance.pickupLogTitle')}</h2>
      {picked.map((d) => {
        const g = d.guardians.find(
          (x) => x.id === d.attendance?.picked_up_guardian_id,
        )
        const person = d.pickupPersons.find(
          (x) => x.id === d.attendance?.picked_up_by,
        )
        return (
          <div
            key={d.child.id}
            className="flex items-center justify-between gap-2"
          >
            <span className="type-body">{d.child.full_name}</span>
            <span className="type-badge text-muted">
              {(d.attendance?.picked_up_at ?? '').slice(11, 16)}
              {' • '}
              {g?.full_name ?? person?.full_name ?? ''}
              {d.attendance?.pickup_code_used
                ? ` • ${t('attendance.pickupLogCodeUsed')}`
                : ''}
            </span>
          </div>
        )
      })}
    </Card>
  )
}
