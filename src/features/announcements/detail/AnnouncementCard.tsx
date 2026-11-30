import { Send, Trash2 } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import { formatDateTimeAr } from '../../../lib/format'
import type { AnnouncementRow } from '../../../types/database'
import { CircularStats } from './CircularStats'

// هوية نونو — الموجة 3: مسودات أولًا، أحدث 3 منشورة بشارة «جديد»
// وحافة كهرمانية، والباقي أرشيف مطوي. البطاقة نفسها كما هي.
export function AnnouncementCard({
  a,
  isNew,
  className,
  canManage,
  onPublish,
  onDelete,
}: {
  a: AnnouncementRow
  isNew: boolean
  className: string
  canManage: boolean
  onPublish: (a: AnnouncementRow) => void
  onDelete: (a: AnnouncementRow) => void
}) {
  const t = useT()
  return (
    <Card className={isNew ? 'border-e-4 border-accent' : undefined}>
      <div className="flex items-start justify-between">
        <div>
          <div className="type-body font-semibold flex items-center gap-2">
            {a.title}
            {isNew && (
              <span className="type-badge text-accent-text font-semibold">
                {t('announcements.newBadge')}
              </span>
            )}
          </div>
          <p className="type-secondary whitespace-pre-wrap">{a.body}</p>
          <div className="type-badge text-muted mt-1">
            {a.published_at
              ? `${t('announcements.publishedBadge')} — ${formatDateTimeAr(a.published_at)}`
              : t('announcements.draftBadge')}
            {a.audience === 'class' &&
              ` • ${t('announcements.classAudience', {
                name: className,
              })}`}
          </div>
          {a.published_at && (
            <CircularStats announcementId={a.id} wantsRsvp={a.wants_rsvp} />
          )}
        </div>
        {canManage && (
          <span className="flex gap-1">
            {!a.published_at && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onPublish(a)}
                aria-label={t('announcements.publish')}
              >
                <Send size={16} />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onDelete(a)}
              aria-label={t('common.delete')}
            >
              <Trash2 size={16} />
            </Button>
          </span>
        )}
      </div>
    </Card>
  )
}
