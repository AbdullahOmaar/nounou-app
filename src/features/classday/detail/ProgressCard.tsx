import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'

export function ProgressCard({
  queued,
  doneCount,
  total,
}: {
  queued: number
  doneCount: number
  total: number
}) {
  const t = useT()
  return (
    /* بطاقة تقدّم التسجيل: عنوان + عدّاد + شريط كهرماني + تلميح */
    <Card className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="type-section">{t('attendance.progressTitle')}</span>
        <span className="flex items-center gap-2">
          {queued > 0 && (
            <span className="type-badge text-bad-text bg-bad-soft rounded-full px-2 py-1">
              {t('attendance.syncPending', { count: queued })}
            </span>
          )}
          <span className="type-section text-accent-text">
            {t('attendance.progress', { done: doneCount, total })}
          </span>
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-soft overflow-hidden">
        <div
          className="h-full bg-accent transition-all"
          style={{ width: total ? `${(doneCount / total) * 100}%` : '0%' }}
        />
      </div>
      {total - doneCount > 0 && (
        <p className="type-secondary text-muted">
          {t('attendance.progressRemaining', { count: total - doneCount })}
        </p>
      )}
    </Card>
  )
}
