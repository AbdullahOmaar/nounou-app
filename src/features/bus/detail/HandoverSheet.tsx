import { Button } from '../../../components/ui/Button'
import { Chip, ChipRow } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { HandoverEntry } from './types'

export function HandoverSheet({
  entry,
  choice,
  onChoice,
  onClose,
  savePending,
  onSave,
}: {
  entry: HandoverEntry | null
  choice: string
  onChoice: (v: string) => void
  onClose: () => void
  savePending: boolean
  onSave: () => Promise<void>
}) {
  const t = useT()
  return (
    <Sheet
      open={Boolean(entry)}
      onClose={onClose}
      title={t('bus.handedTo')}
      footer={
        <Button
          full
          disabled={!choice || savePending}
          onClick={onSave}
        >
          {t('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="type-badge text-muted">{t('bus.handoverHint')}</p>
        <ChipRow>
          {(entry?.pickupPersons ?? []).map((p) => (
            <Chip
              key={p.id}
              active={choice === p.id}
              onClick={() => onChoice(p.id)}
            >
              {p.full_name}
            </Chip>
          ))}
          <Chip
            active={choice === 'doorstep'}
            onClick={() => onChoice('doorstep')}
          >
            {t('bus.handedHome')}
          </Chip>
        </ChipRow>
      </div>
    </Sheet>
  )
}
