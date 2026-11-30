import { useQuery } from '@tanstack/react-query'
import { useT } from '../../../i18n'
import { requireSupabase } from '../../../lib/supabase'

export function CircularStats({
  announcementId,
  wantsRsvp,
}: {
  announcementId: string
  wantsRsvp: boolean
}) {
  const t = useT()
  const stats = useQuery({
    queryKey: ['circular-stats', announcementId],
    queryFn: async () => {
      const db = requireSupabase()
      const reads = await db
        .from('circular_reads')
        .select('guardian_id', { count: 'exact' })
        .eq('announcement_id', announcementId)
      const readCount = reads.count ?? (reads.data ?? []).length
      let attending = 0
      let guests = 0
      let declined = 0
      if (wantsRsvp) {
        const rsvps = await db
          .from('circular_rsvps')
          .select('attending, guests')
          .eq('announcement_id', announcementId)
        for (const r of (rsvps.data ?? []) as {
          attending: boolean
          guests: number
        }[]) {
          if (r.attending) {
            attending += 1
            guests += r.guests
          } else {
            declined += 1
          }
        }
      }
      return { readCount, attending, guests, declined }
    },
  })
  if (!stats.data) return null
  return (
    <div className="type-badge text-muted mt-1">
      {t('announcements.readBy', { count: stats.data.readCount })}
      {wantsRsvp &&
        ` • ${t('announcements.rsvpSummary', {
          attending: stats.data.attending,
          guests: stats.data.guests,
          declined: stats.data.declined,
        })}`}
    </div>
  )
}
