import type { ReactNode } from 'react'
import { Moon, Shapes, Smile, UtensilsCrossed } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { useT } from '../../i18n'
import type { AteAmount, ChildPhotoRow, DailyReportRow, Mood } from '../../types/database'
import type { DayChild } from '../classday/api'
import type { ReportTab } from './ReportsPage'

interface ChildListProps {
  visibleChildren: DayChild[]
  tab: ReportTab
  childState: (d: DayChild) => ReportTab | 'absent'
  reportByChild: Map<string, DailyReportRow>
  photosByChild: Map<string, (ChildPhotoRow & { childIds: string[]; url: string | null })[]>
  openEditor: (childId: string, childName: string) => void
  ateLabel: (a: AteAmount) => string
  moodLabel: (m: Mood) => string
}

export function ChildList({
  visibleChildren,
  tab,
  childState,
  reportByChild,
  photosByChild,
  openEditor,
  ateLabel,
  moodLabel,
}: ChildListProps) {
  const t = useT()
  return (
    <section className="flex flex-col gap-2">
      {visibleChildren.length === 0 ? (
        <EmptyState
          title={
            tab === 'notWritten'
              ? t('reports.emptyNotWritten')
              : tab === 'ready'
                ? t('reports.emptyReady')
                : t('reports.emptySent')
          }
        />
      ) : (
        visibleChildren.map((d) => {
          const report = reportByChild.get(d.child.id)
          const state = childState(d)
          // X2 (3A-378): الغائب/في إجازة يظهر بشارة «غائب» وبطاقته
          // معطلة — لا كتابة تقرير ولا نشر لمن لم يحضر.
          if (state === 'absent') {
            return (
              <Card
                key={d.child.id}
                className="flex items-center justify-between py-3 opacity-70"
              >
                <span className="flex items-center gap-2">
                  <Avatar name={d.child.full_name} />
                  <span className="type-body">{d.child.full_name}</span>
                </span>
                <span className="type-badge rounded-full px-2 py-1 text-bad-text bg-bad-soft">
                  {t('reports.absentBadge')}
                </span>
              </Card>
            )
          }
          if (state === 'notWritten' || !report) {
            return (
              <Card
                key={d.child.id}
                className="flex items-center justify-between py-3 cursor-pointer"
                onClick={() => openEditor(d.child.id, d.child.full_name)}
              >
                <span className="flex items-center gap-2">
                  <Avatar name={d.child.full_name} />
                  <span className="type-body">{d.child.full_name}</span>
                </span>
                <span className="type-badge text-accent-text font-semibold">
                  {t('reports.writeReport')}
                </span>
              </Card>
            )
          }
          const lunchAte =
            (report.meals.find((m) => m.meal === 'lunch')
              ?.ate as AteAmount) ?? 'all'
          const napValue = report.nap_slept
            ? report.nap_from && report.nap_to
              ? `${report.nap_from.slice(0, 5)} – ${report.nap_to.slice(0, 5)}`
              : t('reports.napSlept')
            : t('reports.quickNoSleep')
          const childPhotos = photosByChild.get(d.child.id) ?? []
          const tiles: { icon: ReactNode; value: string; label: string }[] = [
            {
              icon: <UtensilsCrossed size={17} />,
              value: ateLabel(lunchAte),
              label: t('reports.tileMeals'),
            },
            {
              icon: <Moon size={17} />,
              value: napValue,
              label: t('reports.nap'),
            },
            {
              icon: <Shapes size={17} />,
              value: report.activities[0] ?? '—',
              label:
                report.activities.length > 1
                  ? `${t('reports.activities')} ${t('reports.moreActivities', { count: report.activities.length - 1 })}`
                  : t('reports.activities'),
            },
            {
              icon: <Smile size={17} />,
              value: report.mood ? moodLabel(report.mood) : '—',
              label: t('reports.mood'),
            },
          ]
          return (
            <Card
              key={d.child.id}
              className="flex flex-col gap-3 cursor-pointer"
              onClick={() => openEditor(d.child.id, d.child.full_name)}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Avatar name={d.child.full_name} />
                  <span className="type-body font-semibold">{d.child.full_name}</span>
                </span>
                <span
                  className={`type-badge rounded-full px-2 py-1 ${
                    state === 'sent'
                      ? 'text-good-text bg-good-soft'
                      : 'text-muted bg-soft'
                  }`}
                >
                  {state === 'sent'
                    ? t('reports.publishedBadge')
                    : t('reports.draftBadge')}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {tiles.map((tile, i) => (
                  <div
                    key={i}
                    className="bg-soft rounded-xl px-1 py-2 text-center flex flex-col items-center gap-0.5 min-w-0"
                  >
                    <span className="text-primary">{tile.icon}</span>
                    <span className="type-badge font-semibold truncate max-w-full">
                      {tile.value}
                    </span>
                    <span className="type-badge text-muted truncate max-w-full">
                      {tile.label}
                    </span>
                  </div>
                ))}
              </div>
              {childPhotos.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {childPhotos.slice(0, 6).map((p) =>
                    p.url ? (
                      <img
                        key={p.id}
                        src={p.url}
                        alt={p.caption ?? ''}
                        className="w-14 h-14 rounded-2xl object-cover shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <div key={p.id} className="w-14 h-14 rounded-2xl bg-soft shrink-0" />
                    ),
                  )}
                </div>
              )}
            </Card>
          )
        })
      )}
    </section>
  )
}
