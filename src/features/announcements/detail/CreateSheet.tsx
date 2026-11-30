import type { Dispatch, SetStateAction } from 'react'
import { Send } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Chip, ChipRow, Field, Select, TextArea, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { ClassListItem } from '../../classes/api'

export function CreateSheet({
  open,
  onClose,
  title,
  body,
  audience,
  wantsRsvp,
  classId,
  classes,
  createPending,
  setTitle,
  setBody,
  setAudience,
  setWantsRsvp,
  setClassId,
  onSave,
  onPublish,
}: {
  open: boolean
  onClose: () => void
  title: string
  body: string
  audience: 'all' | 'class'
  wantsRsvp: boolean
  classId: string
  classes: ClassListItem[]
  createPending: boolean
  setTitle: Dispatch<SetStateAction<string>>
  setBody: Dispatch<SetStateAction<string>>
  setAudience: Dispatch<SetStateAction<'all' | 'class'>>
  setWantsRsvp: Dispatch<SetStateAction<boolean>>
  setClassId: Dispatch<SetStateAction<string>>
  onSave: () => void
  onPublish: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('announcements.add')}
      footer={
        <span className="flex gap-2">
          <Button
            variant="soft"
            className="flex-1"
            disabled={!title.trim() || !body.trim() || createPending}
            onClick={onSave}
          >
            {t('common.save')}
          </Button>
          <Button
            className="flex-1"
            disabled={!title.trim() || !body.trim() || createPending}
            onClick={onPublish}
          >
            <Send size={16} />
            {t('announcements.publish')}
          </Button>
        </span>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={t('announcements.headline')}>
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={t('announcements.body')}>
          <TextArea value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
        </Field>
        <Field label={t('announcements.audienceLabel')}>
          <ChipRow>
            <Chip active={audience === 'all'} onClick={() => setAudience('all')}>
              {t('announcements.audienceAll')}
            </Chip>
            <Chip active={audience === 'class'} onClick={() => setAudience('class')}>
              {t('announcements.audienceClass')}
            </Chip>
          </ChipRow>
        </Field>
        <Field label={t('announcements.rsvpLabel')}>
          <ChipRow>
            <Chip active={wantsRsvp} onClick={() => setWantsRsvp(true)}>
              {t('announcements.rsvpYes')}
            </Chip>
            <Chip active={!wantsRsvp} onClick={() => setWantsRsvp(false)}>
              {t('announcements.rsvpNo')}
            </Chip>
          </ChipRow>
        </Field>
        {audience === 'class' && (
          <Field label={t('children.class')}>
            <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">—</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    </Sheet>
  )
}
