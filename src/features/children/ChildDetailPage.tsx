import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Chip, ChipRow } from '../../components/ui/form'
import { DangerConfirmSheet } from '../../components/ui/DangerConfirmSheet'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useT } from '../../i18n'
import { todayISO } from '../../lib/format'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { useClasses } from '../classes/hooks'
import { useChildAttendance } from '../classday/hooks'
import { ChildPaymentsTab } from '../invoices/ChildPaymentsTab'
import { useNurserySettings } from '../settings/hooks'
import * as portalApi from '../portal/api'
import * as reportsApi from '../reports/api'
import type { PickupRelation } from '../../types/database'
import { useChild, useChildMutations } from './hooks'
import { AllergyAlert } from './detail/AllergyAlert'
import { AttendanceTab } from './detail/AttendanceTab'
import { HeaderCard } from './detail/HeaderCard'
import { HealthTab } from './detail/HealthTab'
import { OverviewTab } from './detail/OverviewTab'
import { PhotosTab } from './detail/PhotosTab'
import { GuardianSheet } from './detail/GuardianSheet'
import { PickupSheet } from './detail/PickupSheet'

type Tab = 'overview' | 'health' | 'attendance' | 'payments' | 'photos'

/**
 * ملف الطفل: نظرة عامة (أوصياء + استلام + رابط البوابة) / صحة / حضور /
 * مدفوعات (مالك) / صور. مركز كل ما يخص الطفل في التشغيل اليومي.
 */
export function ChildDetailPage() {
  const t = useT()
  const { childId } = useParams()
  const nursery = useCurrentNursery()
  const isOwner = nursery.status === 'ready' && nursery.isOwner
  const canManage =
    nursery.status === 'ready' && nursery.can('can_manage_children')
  const bundle = useChild(childId)
  const mutations = useChildMutations()
  const classes = useClasses()
  const settings = useNurserySettings()
  const [tab, setTab] = useState<Tab>('overview')
  const [guardianOpen, setGuardianOpen] = useState(false)
  const [pickupOpen, setPickupOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [freshLink, setFreshLink] = useState<string | null>(null)

  // الحضور يُجلب دائمًا (مش بس في تبويبه): شارة حالة اليوم في الترويسة
  // بتقرأ صف النهارده منه — نفس الاستعلام المخزّن بنفس المفتاح.
  const attendance = useChildAttendance(childId)
  const photos = useQuery({
    queryKey: ['child-photos', childId],
    enabled: Boolean(childId && tab === 'photos'),
    queryFn: () => reportsApi.listChildPhotos(childId!),
  })
  const tokens = useQuery({
    queryKey: ['child-tokens', bundle.data?.guardians[0]?.id],
    enabled: Boolean(bundle.data?.guardians[0]?.id),
    queryFn: () =>
      portalApi.listTokens(
        nursery.status === 'ready' ? nursery.nurseryId : '',
        bundle.data!.guardians[0].id,
      ),
  })

  if (bundle.isPending) return <LoadingState />
  if (bundle.isError || !bundle.data)
    return (
      <ErrorState
        message={t('common.errorGeneric')}
        onRetry={() => void bundle.refetch()}
      />
    )
  const { child, enrollment, classRow, guardians, pickupPersons, health, medications } =
    bundle.data
  const payer = guardians.find((g) => g.is_payer) ?? guardians[0]
  const activeToken = (tokens.data ?? []).find(
    (tk) => !tk.revoked_at && new Date(tk.expires_at) > new Date(),
  )

  const todayRow = (attendance.data ?? []).find((a) => a.day_date === todayISO())

  const relationLabel = (r: PickupRelation): string =>
    r === 'father'
      ? t('children.relFather')
      : r === 'mother'
        ? t('children.relMother')
        : r === 'grandparent'
          ? t('children.relGrandparent')
          : r === 'driver'
            ? t('children.relDriver')
            : t('children.relOther')

  return (
    <div className="flex flex-col gap-4">
      <HeaderCard
        child={child}
        enrollment={enrollment}
        classRow={classRow}
        classes={classes.data}
        canManage={canManage}
        mutations={mutations}
        nursery={nursery}
        attendanceData={attendance.data}
        todayRow={todayRow}
        onArchive={() => setArchiveOpen(true)}
      />

      <AllergyAlert health={health} />

      <ChipRow>
        <Chip active={tab === 'overview'} onClick={() => setTab('overview')}>
          {t('children.tabOverview')}
        </Chip>
        <Chip active={tab === 'health'} onClick={() => setTab('health')}>
          {t('children.tabHealth')}
        </Chip>
        <Chip active={tab === 'attendance'} onClick={() => setTab('attendance')}>
          {t('children.tabAttendance')}
        </Chip>
        {isOwner && (
          <Chip active={tab === 'payments'} onClick={() => setTab('payments')}>
            {t('children.tabPayments')}
          </Chip>
        )}
        <Chip active={tab === 'photos'} onClick={() => setTab('photos')}>
          {t('children.tabPhotos')}
        </Chip>
      </ChipRow>

      {tab === 'overview' && (
        <OverviewTab
          child={child}
          guardians={guardians}
          pickupPersons={pickupPersons}
          payer={payer}
          activeToken={activeToken}
          freshLink={freshLink}
          onFreshLink={setFreshLink}
          canManage={canManage}
          isOwner={isOwner}
          hasSettings={Boolean(settings.data)}
          mutations={mutations}
          nurseryId={nursery.status === 'ready' ? nursery.nurseryId : ''}
          onTokensRefetch={() => void tokens.refetch()}
          relationLabel={relationLabel}
          onAddGuardian={() => setGuardianOpen(true)}
          onAddPickup={() => setPickupOpen(true)}
        />
      )}

      {tab === 'health' && (
        <HealthTab
          childId={child.id}
          health={health}
          medications={medications}
          canManage={canManage}
          mutations={mutations}
        />
      )}

      {tab === 'attendance' && (
        <AttendanceTab isPending={attendance.isPending} rows={attendance.data} />
      )}

      {tab === 'payments' && isOwner && <ChildPaymentsTab childId={child.id} />}

      {tab === 'photos' && (
        <PhotosTab isPending={photos.isPending} photos={photos.data} />
      )}

      <GuardianSheet
        open={guardianOpen}
        onClose={() => setGuardianOpen(false)}
        onSubmit={async (input) => {
          await mutations.addGuardian.mutateAsync({ childId: child.id, input })
          setGuardianOpen(false)
        }}
      />
      <PickupSheet
        open={pickupOpen}
        onClose={() => setPickupOpen(false)}
        onSubmit={async (input) => {
          await mutations.savePickup.mutateAsync({ childId: child.id, input })
          setPickupOpen(false)
        }}
      />
      <DangerConfirmSheet
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        title={t('common.archive')}
        entityName={child.full_name}
        lines={[t('children.deleteConfirm', { name: child.full_name })]}
        mode="archive"
        confirmLabel={t('common.archive')}
        onConfirm={() => {
          void mutations.archive.mutateAsync(child.id).then(() => setArchiveOpen(false))
        }}
      />
    </div>
  )
}
