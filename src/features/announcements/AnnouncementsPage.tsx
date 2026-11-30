import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Megaphone, Plus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useT } from '../../i18n'
import { requireSupabase } from '../../lib/supabase'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { useAuth } from '../../lib/AuthProvider'
import { invalidatePrefixes } from '../../lib/invalidate'
import { useClasses } from '../classes/hooks'
import type { AnnouncementRow } from '../../types/database'
import { AnnouncementCard } from './detail/AnnouncementCard'
import { CreateSheet } from './detail/CreateSheet'
import { DeleteConfirmSheet } from './detail/DeleteConfirmSheet'
import { enqueueAnnouncementAlert } from './detail/enqueueAlert'

/** إعلانات الحضانة: مسودة → نشر يظهر في بوابات الأهالي فوراً */
export function AnnouncementsPage() {
  const t = useT()
  const nursery = useCurrentNursery()
  const nurseryId = nursery.status === 'ready' ? nursery.nurseryId : null
  const canManage =
    nursery.status === 'ready' && nursery.can('can_manage_announcements')
  const { user } = useAuth()
  const qc = useQueryClient()
  const classes = useClasses()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState<'all' | 'class'>('all')
  const [wantsRsvp, setWantsRsvp] = useState(false)
  const [classId, setClassId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementRow | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const announcements = useQuery({
    queryKey: ['announcements', nurseryId],
    enabled: Boolean(nurseryId),
    queryFn: async (): Promise<AnnouncementRow[]> => {
      const db = requireSupabase()
      const { data, error } = await db
        .from('announcements')
        .select('*')
        .eq('nursery_id', nurseryId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as AnnouncementRow[]
    },
  })
  const refresh = () => invalidatePrefixes(qc, ['announcements'])
  const create = useMutation({
    mutationFn: async (publish: boolean) => {
      const db = requireSupabase()
      const { error } = await db.from('announcements').insert({
        nursery_id: nurseryId!,
        title: title.trim(),
        body: body.trim(),
        audience,
        wants_rsvp: wantsRsvp,
        class_id: audience === 'class' ? classId || null : null,
        published_at: publish ? new Date().toISOString() : null,
        created_by: user?.id ?? null,
      })
      if (error) throw error
      return publish
    },
    onSuccess: (wasPublish) => {
      refresh()
      setSheetOpen(false)
      if (wasPublish) {
        void enqueueAnnouncementAlert(
          nurseryId!,
          title.trim(),
          nursery.status === 'ready' && nursery.isOwner,
          audience,
          audience === 'class' ? classId || null : null,
        )
      }
      setTitle('')
      setBody('')
    },
  })
  const publish = useMutation({
    mutationFn: async (a: AnnouncementRow) => {
      const db = requireSupabase()
      const { error } = await db
        .from('announcements')
        .update({ published_at: new Date().toISOString() })
        .eq('id', a.id)
      if (error) throw error
      return a
    },
    onSuccess: (a) => {
      refresh()
      void enqueueAnnouncementAlert(
        nurseryId!,
        a.title,
        nursery.status === 'ready' && nursery.isOwner,
        a.audience,
        a.class_id,
      )
    },
  })
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const db = requireSupabase()
      const { error } = await db.from('announcements').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: refresh,
  })

  if (announcements.isPending) return <LoadingState />
  if (announcements.isError)
    return (
      <ErrorState
        message={t('common.errorGeneric')}
        onRetry={() => void announcements.refetch()}
      />
    )
  const list = announcements.data ?? []
  const drafts = list.filter((a) => !a.published_at)
  const publishedList = list.filter((a) => a.published_at)
  const latest = publishedList.slice(0, 3)
  const archive = publishedList.slice(3)

  return (
    <div className="flex flex-col gap-2">
      {canManage && (
        <Button variant="soft" onClick={() => setSheetOpen(true)}>
          <Plus size={16} />
          {t('announcements.add')}
        </Button>
      )}
      {list.length === 0 ? (
        <EmptyState
          title={t('announcements.emptyTitle')}
          hint={t('announcements.emptyBody')}
          icon={Megaphone}
        />
      ) : (
        <>
          {drafts.length > 0 && (
            <>
              <h2 className="type-section mt-1">{t('announcements.draftsTitle')}</h2>
              {drafts.map((a) => (
                <AnnouncementCard
                  key={a.id}
                  a={a}
                  isNew={false}
                  className={
                    (classes.data ?? []).find((c) => c.id === a.class_id)?.name ?? ''
                  }
                  canManage={canManage}
                  onPublish={(row) => publish.mutate(row)}
                  onDelete={(row) => setDeleteTarget(row)}
                />
              ))}
            </>
          )}
          {latest.length > 0 && (
            <>
              <h2 className="type-section mt-1">{t('announcements.latestTitle')}</h2>
              {latest.map((a) => (
                <AnnouncementCard
                  key={a.id}
                  a={a}
                  isNew
                  className={
                    (classes.data ?? []).find((c) => c.id === a.class_id)?.name ?? ''
                  }
                  canManage={canManage}
                  onPublish={(row) => publish.mutate(row)}
                  onDelete={(row) => setDeleteTarget(row)}
                />
              ))}
            </>
          )}
          {archive.length > 0 && (
            <>
              <button
                type="button"
                className="flex items-center justify-between w-full bg-transparent border-0 cursor-pointer text-text py-1"
                aria-expanded={archiveOpen}
                onClick={() => setArchiveOpen((v) => !v)}
              >
                <span className="type-section">
                  {t('announcements.archiveTitle')} ({archive.length})
                </span>
                <ChevronDown
                  size={20}
                  className={`text-muted transition-transform ${archiveOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {archiveOpen &&
                archive.map((a) => (
                  <AnnouncementCard
                    key={a.id}
                    a={a}
                    isNew={false}
                    className={
                      (classes.data ?? []).find((c) => c.id === a.class_id)?.name ?? ''
                    }
                    canManage={canManage}
                    onPublish={(row) => publish.mutate(row)}
                    onDelete={(row) => setDeleteTarget(row)}
                  />
                ))}
            </>
          )}
        </>
      )}

      <CreateSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={title}
        body={body}
        audience={audience}
        wantsRsvp={wantsRsvp}
        classId={classId}
        classes={classes.data ?? []}
        createPending={create.isPending}
        setTitle={setTitle}
        setBody={setBody}
        setAudience={setAudience}
        setWantsRsvp={setWantsRsvp}
        setClassId={setClassId}
        onSave={() => create.mutate(false)}
        onPublish={() => create.mutate(true)}
      />

      <DeleteConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        entityName={deleteTarget?.title ?? ''}
        onConfirm={() => {
          if (deleteTarget) {
            void remove.mutateAsync(deleteTarget.id).then(() => setDeleteTarget(null))
          }
        }}
      />
    </div>
  )
}
