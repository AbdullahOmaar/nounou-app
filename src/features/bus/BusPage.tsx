import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bus as BusIcon } from 'lucide-react'
import { Chip, ChipRow } from '../../components/ui/form'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { useT } from '../../i18n'
import { todayISO } from '../../lib/format'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { useAuth } from '../../lib/AuthProvider'
import { invalidatePrefixes } from '../../lib/invalidate'
import { useMembers } from '../settings/hooks'
import type { BusDirection } from '../../types/database'
import * as api from './api'
import { RouteBar } from './detail/RouteBar'
import { DayListTab } from './detail/DayListTab'
import { SubsTab } from './detail/SubsTab'
import { RouteSheet } from './detail/RouteSheet'
import { SubSheet } from './detail/SubSheet'
import { CloseSheet } from './detail/CloseSheet'
import { HandoverSheet } from './detail/HandoverSheet'
import type { HandoverEntry } from './detail/types'

/**
 * الباص البسيط: خطوط + اشتراكات شهرية (تغذي سطر الباص في الفواتير) +
 * قوائم يومية ركوب/نزول بتعليم لمسي واحد + بث حي لموقع الباص (3A-414).
 */
export function BusPage() {
  const t = useT()
  const showToast = useToast()
  const nursery = useCurrentNursery()
  const nurseryId = nursery.status === 'ready' ? nursery.nurseryId : null
  const canBus = nursery.status === 'ready' && nursery.can('can_manage_bus')
  const { user } = useAuth()
  const qc = useQueryClient()
  const members = useMembers()
  const [routeId, setRouteId] = useState('')
  const [tab, setTab] = useState<'lists' | 'subs'>('lists')
  const [direction, setDirection] = useState<BusDirection>('to_nursery')
  const [closeOpen, setCloseOpen] = useState(false)
  const [routeSheet, setRouteSheet] = useState(false)
  const [routeName, setRouteName] = useState('')
  const [routeSupervisor, setRouteSupervisor] = useState('')
  // X1 (3A-378): ورقة تسليم النزول — المستلم اختيار إجباري صريح
  const [handoverEntry, setHandoverEntry] = useState<HandoverEntry | null>(null)
  const [handoverChoice, setHandoverChoice] = useState('')
  const [subSheet, setSubSheet] = useState(false)
  const [subChild, setSubChild] = useState('')
  const [subFee, setSubFee] = useState('')
  const date = todayISO()

  const routes = useQuery({
    queryKey: ['bus-routes', nurseryId],
    enabled: Boolean(nurseryId),
    queryFn: () => api.listRoutes(nurseryId!),
  })
  const activeRouteId = routeId || routes.data?.[0]?.id || ''
  const subs = useQuery({
    queryKey: ['bus-subs', activeRouteId],
    enabled: Boolean(activeRouteId),
    queryFn: () => api.listSubscriptions(activeRouteId),
  })
  const dayList = useQuery({
    queryKey: ['bus-list', nurseryId, activeRouteId, date, direction],
    enabled: Boolean(nurseryId && activeRouteId && tab === 'lists'),
    queryFn: () => api.getOrBuildDayList(nurseryId!, activeRouteId, date, direction),
  })
  const allChildren = useQuery({
    queryKey: ['children', nurseryId],
    enabled: Boolean(nurseryId && subSheet),
    queryFn: () => api.listAllChildren(nurseryId!),
  })

  const refresh = () =>
    invalidatePrefixes(qc, ['bus-routes', 'bus-subs', 'bus-list', 'invoices'])
  const saveRoute = useMutation({
    mutationFn: () =>
      api.saveRoute(nurseryId!, {
        name: routeName,
        supervisor_member_id: routeSupervisor || null,
      }),
    onSuccess: () => {
      refresh()
      setRouteSheet(false)
      setRouteName('')
    },
  })
  const saveSub = useMutation({
    mutationFn: () =>
      api.saveSubscription(nurseryId!, {
        child_id: subChild,
        route_id: activeRouteId,
        monthly_fee: parseFloat(subFee) || 0,
      }),
    onSuccess: () => {
      refresh()
      setSubSheet(false)
    },
  })
  const deleteSub = useMutation({
    mutationFn: (id: string) => api.deleteSubscription(id),
    onSuccess: refresh,
  })
  const setStatus = useMutation({
    mutationFn: (args: {
      entryId: string
      status: 'done' | 'absent' | 'pending'
      handedTo?: string | null
      doorstep?: boolean
    }) =>
      api.setEntryStatus(
        args.entryId,
        args.status,
        user?.id ?? null,
        args.handedTo ?? null,
        args.doorstep ?? false,
      ),
    onSuccess: refresh,
  })
  const closeTrip = useMutation({
    mutationFn: (args: { listId: string; summary: string }) =>
      api.closeBusTrip(nurseryId!, args.listId, args.summary),
    onSuccess: () => {
      setCloseOpen(false)
      showToast(t('bus.tripClosed'))
    },
  })

  if (routes.isPending) return <LoadingState />
  if (routes.isError)
    return (
      <ErrorState
        message={t('common.errorGeneric')}
        onRetry={() => void routes.refetch()}
      />
    )

  const entries = dayList.data?.entries ?? []
  const activeRoute = (routes.data ?? []).find((r) => r.id === activeRouteId)
  const supervisorName = activeRoute?.supervisor_member_id
    ? (members.data ?? []).find((m) => m.id === activeRoute.supervisor_member_id)
        ?.display_name
    : undefined

  return (
    <div className="flex flex-col gap-3">
      <RouteBar
        routes={routes.data ?? []}
        activeRouteId={activeRouteId}
        canBus={canBus}
        onSelect={setRouteId}
        onAddRoute={() => setRouteSheet(true)}
      />

      {(routes.data ?? []).length === 0 ? (
        <EmptyState
          title={t('bus.emptyRoutes')}
          hint={t('bus.emptyRoutesBody')}
          icon={BusIcon}
        />
      ) : (
        <>
          <ChipRow>
            <Chip active={tab === 'lists'} onClick={() => setTab('lists')}>
              {t('bus.todayLists')}
            </Chip>
            <Chip active={tab === 'subs'} onClick={() => setTab('subs')}>
              {t('bus.subscribers')}
            </Chip>
          </ChipRow>

          {tab === 'lists' && (
            <DayListTab
              direction={direction}
              onDirection={setDirection}
              isPending={dayList.isPending}
              entries={entries}
              canBus={canBus}
              routeName={activeRoute?.name ?? ''}
              supervisorName={supervisorName}
              listId={dayList.data?.list.id}
              onSetStatus={(args) => setStatus.mutate(args)}
              onHandover={(h) => {
                setHandoverEntry(h)
                setHandoverChoice('')
              }}
              onCloseTrip={() => setCloseOpen(true)}
            />
          )}

          {tab === 'subs' && (
            <SubsTab
              subs={subs.data}
              canBus={canBus}
              onAdd={() => setSubSheet(true)}
              onDelete={(id) => deleteSub.mutate(id)}
            />
          )}
        </>
      )}

      <RouteSheet
        open={routeSheet}
        onClose={() => setRouteSheet(false)}
        routeName={routeName}
        onRouteName={setRouteName}
        routeSupervisor={routeSupervisor}
        onRouteSupervisor={setRouteSupervisor}
        members={members.data}
        savePending={saveRoute.isPending}
        onSave={() => saveRoute.mutate()}
      />

      <SubSheet
        open={subSheet}
        onClose={() => setSubSheet(false)}
        subChild={subChild}
        onSubChild={setSubChild}
        allChildren={allChildren.data}
        subFee={subFee}
        onSubFee={setSubFee}
        savePending={saveSub.isPending}
        onSave={() => saveSub.mutate()}
      />

      {/* 420-S2: إغلاق الرحلة بتسوية «لا طفل منسيّ» */}
      <CloseSheet
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        entries={entries}
        direction={direction}
        onSetStatus={(args) => setStatus.mutate(args)}
        isPending={closeTrip.isPending}
        listId={dayList.data?.list.id}
        onConfirm={(listId, summary) => closeTrip.mutate({ listId, summary })}
      />

      <HandoverSheet
        entry={handoverEntry}
        choice={handoverChoice}
        onChoice={setHandoverChoice}
        onClose={() => setHandoverEntry(null)}
        savePending={setStatus.isPending}
        onSave={async () => {
          if (!handoverEntry || !handoverChoice) return
          const doorstep = handoverChoice === 'doorstep'
          await setStatus.mutateAsync({
            entryId: handoverEntry.id,
            status: 'done',
            handedTo: doorstep ? null : handoverChoice,
            doorstep,
          })
          setHandoverEntry(null)
          setHandoverChoice('')
        }}
      />
    </div>
  )
}
