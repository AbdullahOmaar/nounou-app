import { useT } from '../../../i18n'
import type { BusDirection } from '../../../types/database'

export function DayHero({
  routeName,
  direction,
  supervisorName,
  doneCount,
  total,
}: {
  routeName: string
  direction: BusDirection
  supervisorName: string | undefined
  doneCount: number
  total: number
}) {
  const t = useT()
  return (
    <div className="bg-primary text-on-primary rounded-2xl p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="type-title">{routeName}</h2>
        <span className="type-badge bg-on-primary/15 rounded-full px-2.5 py-1">
          {doneCount === total
            ? t('bus.heroDone')
            : doneCount > 0
              ? t('bus.heroInProgress')
              : t('bus.heroNotStarted')}
        </span>
      </div>
      <p className="type-secondary text-on-primary-muted mt-1">
        {direction === 'to_nursery' ? t('bus.morningList') : t('bus.eveningList')}
        {supervisorName ? ` • ${t('bus.supervisor')}: ${supervisorName}` : ''}
      </p>
      <div className="h-2 rounded-full bg-on-primary/15 mt-3 overflow-hidden">
        <div
          className="h-full bg-accent rounded-full"
          style={{
            width: `${total ? Math.round((doneCount / total) * 100) : 0}%`,
          }}
        />
      </div>
      <p className="type-badge text-on-primary-muted mt-2">
        {t('bus.listProgress', { done: doneCount, total })}
      </p>
    </div>
  )
}
