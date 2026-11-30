import { Card } from '../../components/ui/Card'
import { useT } from '../../i18n'
import * as api from './api'
import { ateLabel, mealLabel, moodLabel } from './portalLabels'

export function DaySection({ day }: { day: api.PortalChildDay }) {
  const t = useT()
  const report = day.report

  return (
    <Card className="flex flex-col gap-3">
      {report ? (
        <div className="flex flex-col gap-2">
          <div className="type-section">{t('portal.reportTitle')}</div>
          {report.meals.length > 0 && (
            <div>
              <div className="type-badge text-muted">{t('portal.mealsTitle')}</div>
              {report.meals.map((m) => (
                <div key={m.meal} className="type-body flex justify-between">
                  <span>{mealLabel(t, m.meal)}</span>
                  <span>{ateLabel(t, m.ate)}</span>
                </div>
              ))}
            </div>
          )}
          {(report.nap_from || report.nap_to) && (
            <div className="type-body flex justify-between">
              <span>{t('portal.napTitle')}</span>
              <span>
                {t('portal.napLine', {
                  from: report.nap_from?.slice(0, 5) ?? '',
                  to: report.nap_to?.slice(0, 5) ?? '',
                })}
              </span>
            </div>
          )}
          {report.activities.length > 0 && (
            <div>
              <div className="type-badge text-muted">{t('portal.activitiesTitle')}</div>
              <div className="type-body">{report.activities.join(' • ')}</div>
            </div>
          )}
          {report.mood && (
            <div className="type-body flex justify-between">
              <span>{t('portal.moodTitle')}</span>
              <span>{moodLabel(t, report.mood)}</span>
            </div>
          )}
          {report.note && <p className="type-secondary">{report.note}</p>}
        </div>
      ) : (
        <p className="type-secondary text-muted">
          {t('portal.reportNotYet')}
        </p>
      )}
    </Card>
  )
}
