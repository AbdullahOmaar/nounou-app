import { useT } from '../../i18n'
import { Card } from '../../components/ui/Card'
import { formatClock12 } from '../../lib/format'
import * as api from './api'
import { ateLabel, mealLabel, moodLabel } from './portalLabels'

/**
 * هوية نونو — الموجة 1 (DESIGN §6): بطل الاستلام الآمن + ملخص اليوم
 * بصوت نونا + خط اليوم. كل سطر من بيانات اليوم الحية فقط — بلا أي
 * وقت أو نشاط مختلق: الخطوات بلا بيانات تظهر «لسه» بنقطة مجوّفة.
 */
export function PortalDayHero({
  day,
  childName,
}: {
  day: api.PortalChildDay
  childName: string
}) {
  const t = useT()
  const att = day.attendance
  const report = day.report

  // بطل الاستلام: أخضر عند الوصول، وهادئ قبل الوصول/الغياب/الإجازة
  const picked = Boolean(att?.picked_up_at)
  const arrived = Boolean(att?.arrived_at)
  const picker = att?.picked_up_by_name?.trim() ?? ''
  const heroTitle = arrived
    ? t('portal.heroArrived', { name: childName })
    : att?.status === 'absent'
      ? t('portal.heroAbsent', { name: childName })
      : att?.status === 'leave'
        ? t('portal.heroLeave', { name: childName })
        : t('portal.heroNotArrived', { name: childName })
  const heroSub = picked
    ? picker
      ? t('portal.heroPickedUp', {
          time: formatClock12(att!.picked_up_at!),
          person: picker,
        })
      : t('portal.heroPickedUpTime', {
          time: formatClock12(att!.picked_up_at!),
        })
    : arrived
      ? t('portal.heroStillHere', {
          time: formatClock12(att!.arrived_at!),
        })
      : att?.status === 'absent' || att?.status === 'leave'
        ? ''
        : t('portal.heroNotArrivedSub')

  // ملخص نونا الصوتي: ملاحظة المعلمة أولاً، وإلا سطور قصيرة من التقرير
  const voiceLines: string[] = []
  if (report?.note) {
    voiceLines.push(report.note)
  } else if (report) {
    if (report.mood)
      voiceLines.push(
        `${t('portal.moodTitle')}: ${moodLabel(t, report.mood)}`,
      )
    if (report.meals.length > 0)
      voiceLines.push(
        report.meals
          .map((m) => `${mealLabel(t, m.meal)}: ${ateLabel(t, m.ate)}`)
          .join(' • '),
      )
    if (report.nap_from || report.nap_to)
      voiceLines.push(
        t('portal.napLine', {
          from: report.nap_from?.slice(0, 5) ?? '',
          to: report.nap_to?.slice(0, 5) ?? '',
        }),
      )
    if (report.activities.length > 0)
      voiceLines.push(report.activities.join(' • '))
  }

  const breakfast = report?.meals.find((m) => m.meal === 'breakfast')
  const lunch = report?.meals.find((m) => m.meal === 'lunch')
  const steps: { title: string; detail: string; done: boolean }[] = [
    {
      title: t('portal.tlArrival'),
      detail: arrived
        ? formatClock12(att!.arrived_at!)
        : t('attendance.notYetArrived'),
      done: arrived,
    },
    {
      title: t('portal.tlBreakfast'),
      detail: breakfast ? ateLabel(t, breakfast.ate) : t('portal.tlNotYet'),
      done: Boolean(breakfast),
    },
    {
      title: t('portal.tlActivity'),
      detail:
        report && report.activities.length > 0
          ? report.activities.join(' • ')
          : t('portal.tlNotYet'),
      done: Boolean(report && report.activities.length > 0),
    },
    {
      title: t('portal.tlNap'),
      detail:
        report?.nap_from || report?.nap_to
          ? t('portal.napLine', {
              from: report.nap_from?.slice(0, 5) ?? '',
              to: report.nap_to?.slice(0, 5) ?? '',
            })
          : lunch
            ? ateLabel(t, lunch.ate)
            : t('portal.tlNotYet'),
      done: Boolean(report?.nap_from || report?.nap_to || lunch),
    },
    {
      title: t('portal.tlDeparture'),
      detail: picked
        ? formatClock12(att!.picked_up_at!)
        : t('portal.tlPending'),
      done: picked,
    },
  ]

  return (
    <>
      <div
        className={
          arrived
            ? 'bg-ok-text text-on-primary rounded-2xl p-4 shadow-card'
            : 'bg-soft text-text rounded-2xl p-4 shadow-card'
        }
      >
        <div className="type-title">{heroTitle}</div>
        {heroSub && (
          <p className="type-secondary opacity-85 mt-1">{heroSub}</p>
        )}
      </div>

      <Card className="border-s-4 border-accent">
        <div className="type-section text-accent-text mb-1">
          {t('portal.nounaVoiceTitle')}
        </div>
        {voiceLines.length > 0 ? (
          voiceLines.map((line, i) => (
            <p key={i} className="type-body mt-1">
              {line}
            </p>
          ))
        ) : (
          <p className="type-secondary text-muted">
            {t('portal.reportNotYet')}
          </p>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="type-section">
          {t('portal.timelineTitle', { name: childName })}
        </h2>
        {steps.map((s) => (
          <div key={s.title} className="flex items-start gap-3">
            <span
              aria-hidden
              className={
                s.done
                  ? 'mt-1.5 w-3 h-3 shrink-0 rounded-full bg-accent'
                  : 'mt-1.5 w-3 h-3 shrink-0 rounded-full border-2 border-border-interactive'
              }
            />
            <div className="min-w-0">
              <div className="type-body">{s.title}</div>
              <div className="type-badge text-muted">{s.detail}</div>
            </div>
          </div>
        ))}
      </Card>
    </>
  )
}
