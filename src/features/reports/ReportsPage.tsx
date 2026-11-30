import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Chip, ChipRow } from '../../components/ui/form'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { useT } from '../../i18n'
import { todayISO } from '../../lib/format'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { useAuth } from '../../lib/AuthProvider'
import { invalidatePrefixes } from '../../lib/invalidate'
import { useClasses } from '../classes/hooks'
import { getOrCreateClassDay, listDayChildren } from '../classday/api'
import { useNurserySettings } from '../settings/hooks'
import type { AteAmount, MealEntry, MealKind, Mood } from '../../types/database'
import * as api from './api'
import { childrenWithoutReports, reportAccessFor } from './publishLogic'
import { enqueueReport } from './offlineQueue'
import { useReportsOfflineSync } from './hooks'
import { BulkCard } from './BulkCard'
import { PhotosSection } from './PhotosSection'
import { MEALS } from './DraftForm'
import { ChildList } from './ChildList'
import { EditSheet } from './EditSheet'
import { PublishSection } from './PublishSection'
import { makeStopFlag, type StopFlag } from '../../lib/bulk'

export type ReportTab = 'notWritten' | 'ready' | 'sent'

export interface DraftState {
  meals: Record<MealKind, AteAmount>
  source: 'home' | 'nursery'
  napFrom: string
  napTo: string
  napSlept: boolean
  activities: string
  mood: Mood | null
  note: string
}

const EMPTY_DRAFT: DraftState = {
  meals: { breakfast: 'all', snack: 'all', lunch: 'all' },
  source: 'home',
  napFrom: '',
  napTo: '',
  napSlept: true,
  activities: '',
  mood: 'happy',
  note: '',
}

function draftToReport(d: DraftState): api.ReportDraft {
  return {
    meals: MEALS.map((meal) => ({
      meal,
      ate: d.meals[meal],
      source: d.source,
    })) as MealEntry[],
    nap_from: d.napFrom || null,
    nap_to: d.napTo || null,
    nap_slept: d.napSlept,
    activities: d.activities
      .split(/[,،]/)
      .map((a) => a.trim())
      .filter(Boolean),
    mood: d.mood,
    note: d.note.trim() || null,
  }
}



/**
 * التقرير اليومي: اختيار فصل → تعبئة جماعية تُطبَّق على الحاضرين →
 * تعديل المختلف لكل طفل → نشر صريح. الصور من داخل النظام فقط.
 */
export function ReportsPage() {
  const t = useT()
  const nursery = useCurrentNursery()
  const nurseryId = nursery.status === 'ready' ? nursery.nurseryId : null
  const canReports =
    nursery.status === 'ready' && nursery.can('can_manage_reports')
  const canPhotos = nursery.status === 'ready' && nursery.can('can_manage_photos')
  const { user } = useAuth()
  const qc = useQueryClient()
  const showToast = useToast()
  const classes = useClasses()
  const settings = useNurserySettings()
  const [classId, setClassId] = useState<string>('')
  const date = todayISO()
  const activeClassId = classId || classes.data?.[0]?.id || ''

  const day = useQuery({
    queryKey: ['class-day', nurseryId, activeClassId, date],
    enabled: Boolean(nurseryId && activeClassId),
    queryFn: () => getOrCreateClassDay(nurseryId!, activeClassId, date),
  })
  const dayChildren = useQuery({
    queryKey: ['day-children', nurseryId, activeClassId, day.data?.id],
    enabled: Boolean(nurseryId && activeClassId && day.data?.id),
    queryFn: () => listDayChildren(nurseryId!, activeClassId, day.data!.id),
  })
  const reports = useQuery({
    queryKey: ['day-reports', day.data?.id],
    enabled: Boolean(day.data?.id),
    queryFn: () => api.listReportsForDay(day.data!.id),
  })
  const photos = useQuery({
    queryKey: ['day-photos', day.data?.id],
    enabled: Boolean(day.data?.id),
    queryFn: () => api.listPhotosForDay(day.data!.id),
  })

  const refresh = () =>
    invalidatePrefixes(qc, ['day-reports', 'day-photos', 'home', 'child-photos'])
  const saveReport = useMutation({
    // networkMode always (درس 0.1): بلا اتصال يجب أن يفشل الاستدعاء
    // فوراً فيُطابَق التقرير محلياً بدل أن يعلّق في ذاكرة React Query
    networkMode: 'always',
    mutationFn: async (args: { childId: string; draft: DraftState }) => {
      const fields = draftToReport(args.draft)
      try {
        await api.upsertReport(
          nurseryId!,
          day.data!.id,
          args.childId,
          fields,
          user?.id ?? null,
        )
      } catch (err) {
        if (err instanceof Error && err.message === 'report_for_absent_child') {
          throw err
        }
        enqueueReport({
          nurseryId: nurseryId!,
          classDayId: day.data!.id,
          childId: args.childId,
          draft: fields,
          actorId: user?.id ?? null,
        })
        recountQueued()
        throw new Error('queued_offline')
      }
    },
    onSuccess: refresh,
  })
  const publish = useMutation({
    mutationFn: () => api.publishDayReports(day.data!.id),
    onSuccess: () => {
      refresh()
      showToast(t('reports.publishedOk'))
    },
  })
  const { queued, recountQueued } = useReportsOfflineSync(nurseryId ?? null)

  const [bulk, setBulk] = useState<DraftState>(EMPTY_DRAFT)
  const bulkStopRef = useRef<StopFlag>(makeStopFlag())
  const [bulkSaving, setBulkSaving] = useState(false)
  const [editChild, setEditChild] = useState<{ id: string; name: string } | null>(null)
  const [editDraft, setEditDraft] = useState<DraftState>(EMPTY_DRAFT)
  const [tabSel, setTabSel] = useState<ReportTab | null>(null)

  const presentChildren = useMemo(
    () =>
      (dayChildren.data ?? []).filter(
        (d) => d.attendance?.status === 'present' || d.attendance?.status === 'early_leave',
      ),
    [dayChildren.data],
  )
  const reportByChild = useMemo(
    () => new Map((reports.data ?? []).map((r) => [r.child_id, r])),
    [reports.data],
  )
  const unpublishedCount = (reports.data ?? []).filter((r) => !r.published_at).length
  // W2 (3A-374): حاضرون بلا أي تقرير — لن يظهر لهم شيء في البوابة
  const missingReports = childrenWithoutReports(
    presentChildren.map((d) => ({ id: d.child.id, name: d.child.full_name })),
    new Set(reportByChild.keys()),
  )
  const activeClass = (classes.data ?? []).find((c) => c.id === activeClassId)

  // هوية نونو — الموجة 3: تبويبات حالة التقرير + بطاقة بأقسام ثابتة.
  // الحالات مشتقة من نفس بيانات اليوم (لا منطق جديد): غائب ببطاقته
  // المعطلة كما هي داخل تبويب «لسه» ولا يُحسب في عدّاده.
  const listedChildren = (dayChildren.data ?? []).filter(
    (d) => reportAccessFor(d.attendance?.status) !== 'unmarked',
  )
  const childState = (d: (typeof listedChildren)[number]): ReportTab | 'absent' => {
    if (reportAccessFor(d.attendance?.status) === 'absent') return 'absent'
    const r = reportByChild.get(d.child.id)
    return r?.published_at ? 'sent' : r ? 'ready' : 'notWritten'
  }
  const tabCounts: Record<ReportTab, number> = {
    notWritten: listedChildren.filter((d) => childState(d) === 'notWritten').length,
    ready: listedChildren.filter((d) => childState(d) === 'ready').length,
    sent: listedChildren.filter((d) => childState(d) === 'sent').length,
  }
  const tab: ReportTab = tabSel ?? (tabCounts.ready > 0 ? 'ready' : 'notWritten')
  const visibleChildren = listedChildren.filter((d) => {
    const st = childState(d)
    return tab === 'notWritten' ? st === 'notWritten' || st === 'absent' : st === tab
  })
  const photosByChild = useMemo(() => {
    const map = new Map<string, NonNullable<typeof photos.data>>()
    for (const p of photos.data ?? []) {
      for (const cid of p.childIds) {
        const arr = map.get(cid) ?? []
        arr.push(p)
        map.set(cid, arr)
      }
    }
    return map
  }, [photos.data])

  const openEditor = (childId: string, childName: string) => {
    const existing = reportByChild.get(childId)
    setEditDraft(
      existing
        ? {
            meals: {
              breakfast:
                (existing.meals.find((m) => m.meal === 'breakfast')
                  ?.ate as AteAmount) ?? 'all',
              snack:
                (existing.meals.find((m) => m.meal === 'snack')
                  ?.ate as AteAmount) ?? 'all',
              lunch:
                (existing.meals.find((m) => m.meal === 'lunch')
                  ?.ate as AteAmount) ?? 'all',
            },
            source:
              (existing.meals[0]?.source as 'home' | 'nursery') ?? 'home',
            napFrom: existing.nap_from?.slice(0, 5) ?? '',
            napTo: existing.nap_to?.slice(0, 5) ?? '',
            napSlept: existing.nap_slept ?? true,
            activities: existing.activities.join(t('format.listSep')),
            mood: existing.mood ?? 'happy',
            note: existing.note ?? '',
          }
        : bulk,
    )
    setEditChild({ id: childId, name: childName })
  }

  // حلقة الحفظ الجماعي — كانت جسم onClick لزر «طبّق على الكل» داخل البطاقة؛
  // نُقلت هنا حرفياً لأنها تحتاج saveReport + presentChildren + bulkStopRef.
  const applyBulk = async () => {
    bulkStopRef.current = makeStopFlag()
    setBulkSaving(true)
    let savedCount = 0
    try {
      for (const d of presentChildren) {
        if (bulkStopRef.current.shouldStop()) {
          showToast(
            t('common.bulkStopped', {
              done: savedCount,
              total: presentChildren.length,
            }),
          )
          return
        }
        await saveReport.mutateAsync({ childId: d.child.id, draft: bulk })
        savedCount += 1
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'queued_offline') {
        showToast(t('reports.savedOffline'))
      } else {
        showToast(t('common.errorGeneric'), 'error')
      }
    } finally {
      setBulkSaving(false)
    }
  }

  const mealLabel = (m: MealKind): string =>
    m === 'breakfast'
      ? t('reports.mealBreakfast')
      : m === 'snack'
        ? t('reports.mealSnack')
        : t('reports.mealLunch')
  const ateLabel = (a: AteAmount): string =>
    a === 'all'
      ? t('reports.ateAll')
      : a === 'most'
        ? t('reports.ateMost')
        : a === 'some'
          ? t('reports.ateSome')
          : t('reports.ateNone')
  const moodLabel = (m: Mood): string =>
    m === 'happy'
      ? t('reports.moodHappy')
      : m === 'calm'
        ? t('reports.moodCalm')
        : m === 'sad'
          ? t('reports.moodSad')
          : m === 'tired'
            ? t('reports.moodTired')
            : t('reports.moodSick')

  if (classes.isPending) return <LoadingState />
  if ((classes.data ?? []).length === 0)
    return <EmptyState title={t('classes.emptyTitle')} hint={t('classes.emptyBody')} />

  return (
    <div className="flex flex-col gap-4">
      <ChipRow>
        {(classes.data ?? []).map((c) => (
          <Chip
            key={c.id}
            active={activeClassId === c.id}
            onClick={() => setClassId(c.id)}
          >
            {c.name}
          </Chip>
        ))}
      </ChipRow>

      {day.isPending || dayChildren.isPending || reports.isPending ? (
        <LoadingState />
      ) : day.isError || dayChildren.isError ? (
        <ErrorState
          message={t('common.errorGeneric')}
          onRetry={() => void dayChildren.refetch()}
        />
      ) : (
        <>
          {canReports && (
            <BulkCard
              draft={bulk}
              setDraft={setBulk}
              className={activeClass?.name ?? ''}
              napEnabled={activeClass?.nap_enabled !== false}
              mealLabel={mealLabel}
              ateLabel={ateLabel}
              moodLabel={moodLabel}
              savePending={saveReport.isPending}
              presentCount={presentChildren.length}
              bulkSaving={bulkSaving}
              onApply={applyBulk}
              onStop={() => bulkStopRef.current.stop()}
            />
          )}

          <ChipRow>
            {(
              [
                ['notWritten', t('reports.tabNotWritten'), tabCounts.notWritten],
                ['ready', t('reports.tabReady'), tabCounts.ready],
                ['sent', t('reports.tabSent'), tabCounts.sent],
              ] as [ReportTab, string, number][]
            ).map(([key, label, count]) => (
              <Chip key={key} active={tab === key} onClick={() => setTabSel(key)}>
                {label} • {count}
              </Chip>
            ))}
          </ChipRow>

          <ChildList
            visibleChildren={visibleChildren}
            tab={tab}
            childState={childState}
            reportByChild={reportByChild}
            photosByChild={photosByChild}
            openEditor={openEditor}
            ateLabel={ateLabel}
            moodLabel={moodLabel}
          />

          {queued > 0 && (
            <span className="type-badge text-bad-text bg-bad-soft rounded-full px-2 py-1 self-start">
              {t('reports.syncPending', { count: queued })}
            </span>
          )}

          <PublishSection
            canReports={canReports}
            unpublishedCount={unpublishedCount}
            missingReports={missingReports}
            onPublish={async () => {
              await publish.mutateAsync()
            }}
          />

          <PhotosSection
            nurseryId={nurseryId!}
            classDayId={day.data!.id}
            actorId={user?.id ?? null}
            canPhotos={canPhotos}
            cap={settings.data?.photo_daily_cap ?? null}
            dayChildren={dayChildren.data ?? []}
            photos={photos.data ?? []}
            photosLoading={photos.isPending}
            onChanged={refresh}
          />
        </>
      )}

      <EditSheet
        editChild={editChild}
        onClose={() => setEditChild(null)}
        editDraft={editDraft}
        setEditDraft={setEditDraft}
        napEnabled={activeClass?.nap_enabled !== false}
        mealLabel={mealLabel}
        ateLabel={ateLabel}
        moodLabel={moodLabel}
        savePending={saveReport.isPending}
        onSave={(childId, draft) => saveReport.mutateAsync({ childId, draft })}
        printInfo={
          nursery.status === 'ready'
            ? {
                nurseryName: nursery.nursery.name,
                logoUrl: nursery.nursery.logo_url,
                brandColor: nursery.nursery.brand_color,
              }
            : null
        }
        date={date}
      />
    </div>
  )
}
