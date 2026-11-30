import { useState } from 'react'
import { Archive, BookOpen } from 'lucide-react'
import { openPrintDocument } from '../../../lib/printDoc'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { Field, Select } from '../../../components/ui/form'
import { useToast } from '../../../components/ui/toast'
import { useT } from '../../../i18n'
import { ageLabel, formatClock12 } from '../../../lib/format'
import type { useCurrentNursery } from '../../../hooks/useCurrentNursery'
import type {
  ChildRow,
  ClassRow,
  EnrollmentRow,
} from '../../../types/database'
import type { ChildAttendanceItem } from '../../classday/api'
import type { useChildMutations } from '../hooks'
import * as reportsApi from '../../reports/api'

export function HeaderCard({
  child,
  enrollment,
  classRow,
  classes,
  canManage,
  mutations,
  nursery,
  attendanceData,
  todayRow,
  onArchive,
}: {
  child: ChildRow
  enrollment: EnrollmentRow | null
  classRow: ClassRow | null
  classes: ClassRow[] | undefined
  canManage: boolean
  mutations: ReturnType<typeof useChildMutations>
  nursery: ReturnType<typeof useCurrentNursery>
  attendanceData: ChildAttendanceItem[] | undefined
  todayRow: ChildAttendanceItem | undefined
  onArchive: () => void
}) {
  const t = useT()
  const showToast = useToast()
  const [growthBusy, setGrowthBusy] = useState(false)

  return (
    <Card>
      <div className="flex flex-col items-center text-center gap-1">
        <Avatar name={child.full_name} size={72} />
        <div className="type-title">{child.full_name}</div>
        <div className="type-secondary text-muted">
          {[classRow?.name ?? t('children.noClass'), ageLabel(child.birth_date) ?? '', `#${child.public_code}`]
            .filter(Boolean)
            .join(' • ')}
        </div>
        <div className="type-badge text-muted">
          {child.photo_consent
            ? `📷 ${t('children.photoConsent')}`
            : `🚫 ${t('children.photoConsent')}`}
        </div>
        {attendanceData &&
          (todayRow?.status === 'absent' ? (
            <span className="type-badge rounded-full bg-bad-soft text-bad-text px-3 py-1 mt-1">
              {t('children.todayAbsent')}
            </span>
          ) : todayRow?.status === 'leave' ? (
            <span className="type-badge rounded-full bg-warn-soft text-warn-text px-3 py-1 mt-1">
              {t('children.todayLeave')}
            </span>
          ) : todayRow ? (
            <span className="type-badge rounded-full bg-ok-soft text-ok-text px-3 py-1 mt-1">
              {t('children.todayPresent')}
              {todayRow.picked_up_at
                ? ` • ${t('children.todayPickedUp', { time: formatClock12(todayRow.picked_up_at) })}`
                : todayRow.arrived_at
                  ? ` • ${formatClock12(todayRow.arrived_at)}`
                  : ''}
            </span>
          ) : (
            <span className="type-badge rounded-full bg-soft text-muted px-3 py-1 mt-1">
              {t('children.todayNotYet')}
            </span>
          ))}
      </div>
      <div className="mt-3">
        <Button
          variant="soft"
          size="sm"
          disabled={growthBusy}
          onClick={async () => {
            if (nursery.status !== 'ready') return
            setGrowthBusy(true)
            try {
              const [childPhotos, childReports] = await Promise.all([
                child.photo_consent
                  ? reportsApi.listChildPhotos(child.id, 24)
                  : Promise.resolve([]),
                reportsApi.listChildReports(child.id, 12),
              ])
              const moodText = (m: string | null): string =>
                m === 'happy'
                  ? t('reports.moodHappy')
                  : m === 'calm'
                    ? t('reports.moodCalm')
                    : m === 'sad'
                      ? t('reports.moodSad')
                      : m === 'tired'
                        ? t('reports.moodTired')
                        : '—'
              const opened = openPrintDocument({
                nurseryName: nursery.nursery.name,
                logoUrl: nursery.nursery.logo_url,
                brandColor: nursery.nursery.brand_color,
                title: t('children.growthTitle', { name: child.full_name }),
                sections: [
                  {
                    type: 'kv',
                    rows: [
                      { label: t('children.class'), value: classRow?.name ?? t('children.noClass') },
                      { label: t('children.growthCode'), value: '#' + child.public_code },
                      { label: t('children.growthPhotos'), value: String(childPhotos.length) },
                      { label: t('children.growthReports'), value: String(childReports.length) },
                    ],
                  },
                  ...(childPhotos.length > 0
                    ? [
                        {
                          type: 'images' as const,
                          urls: childPhotos
                            .map((ph) => ph.url)
                            .filter((u): u is string => Boolean(u)),
                        },
                      ]
                    : []),
                  ...(childReports.length > 0
                    ? [
                        {
                          type: 'table' as const,
                          head: [
                            t('children.growthDate'),
                            t('reports.mood'),
                            t('reports.nap'),
                            t('children.growthNote'),
                          ],
                          rows: childReports.map((r) => [
                            r.date,
                            moodText(r.mood),
                            r.nap_slept ? t('reports.quickSlept') : t('reports.quickNoSleep'),
                            (r.note ?? '') ||
                              (Array.isArray(r.activities)
                                ? r.activities.join(', ')
                                : (r.activities ?? '')),
                          ]),
                        },
                      ]
                    : []),
                ],
                footerNote: t('pub.poweredBy'),
              })
              if (!opened) showToast(t('common.errorGeneric'), 'error')
            } catch {
              showToast(t('common.errorGeneric'), 'error')
            } finally {
              setGrowthBusy(false)
            }
          }}
        >
          <BookOpen size={16} />
          {t('children.growthFile')}
        </Button>
      </div>
      {canManage && (
        <div className="flex gap-2 mt-3 flex-wrap">
          <Field label={t('children.class')}>
            <Select
              value={enrollment?.class_id ?? ''}
              onChange={async (e) => {
                try {
                  await mutations.moveClass.mutateAsync({
                    childId: child.id,
                    classId: e.target.value || null,
                  })
                } catch (err) {
                  showToast(
                    err instanceof Error && err.message === 'class_full'
                      ? t('children.classFull')
                      : t('common.errorGeneric'),
                    'error',
                  )
                }
              }}
            >
              <option value="">{t('children.noClass')}</option>
              {(classes ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={child.photo_consent}
              onChange={(e) =>
                void mutations.update.mutateAsync({
                  childId: child.id,
                  patch: { photo_consent: e.target.checked },
                })
              }
              className="w-5 h-5 accent-[var(--color-primary)]"
            />
            <span className="type-body">{t('children.photoConsent')}</span>
          </label>
          <Button variant="ghost" size="sm" onClick={onArchive}>
            <Archive size={16} />
            {t('common.archive')}
          </Button>
        </div>
      )}
    </Card>
  )
}
