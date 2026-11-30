import { useT } from '../../i18n'
import { Chip, ChipRow, Field, TextArea, TextInput } from '../../components/ui/form'
import type { AteAmount, MealKind, Mood } from '../../types/database'
import type { DraftState } from './ReportsPage'
import { VoiceNoteButton } from './VoiceNoteButton'

export const MEALS: MealKind[] = ['breakfast', 'snack', 'lunch']
const ATE: AteAmount[] = ['all', 'most', 'some', 'none']
const MOODS: Mood[] = ['happy', 'calm', 'sad', 'tired', 'sick']

interface DraftFormProps {
  draft: DraftState
  setDraft: (d: DraftState) => void
  napEnabled: boolean
  mealLabel: (m: MealKind) => string
  ateLabel: (a: AteAmount) => string
  moodLabel: (m: Mood) => string
}

export function DraftForm({
  draft,
  setDraft,
  napEnabled,
  mealLabel,
  ateLabel,
  moodLabel,
}: DraftFormProps) {
  const t = useT()
  return (
    <div className="flex flex-col gap-3">
      {MEALS.map((meal) => (
        <Field key={meal} label={mealLabel(meal)}>
          <ChipRow wrap>
            {ATE.map((a) => (
              <Chip
                key={a}
                active={draft.meals[meal] === a}
                onClick={() =>
                  setDraft({ ...draft, meals: { ...draft.meals, [meal]: a } })
                }
              >
                {ateLabel(a)}
              </Chip>
            ))}
          </ChipRow>
        </Field>
      ))}
      <Field label={t('reports.mealSource')}>
        <ChipRow wrap>
          <Chip
            active={draft.source === 'home'}
            onClick={() => setDraft({ ...draft, source: 'home' })}
          >
            {t('reports.sourceHome')}
          </Chip>
          <Chip
            active={draft.source === 'nursery'}
            onClick={() => setDraft({ ...draft, source: 'nursery' })}
          >
            {t('reports.sourceNursery')}
          </Chip>
        </ChipRow>
      </Field>
      {napEnabled && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('reports.napFrom')}>
            <TextInput
              type="time"
              value={draft.napFrom}
              onChange={(e) => setDraft({ ...draft, napFrom: e.target.value })}
            />
          </Field>
          <Field label={t('reports.napTo')}>
            <TextInput
              type="time"
              value={draft.napTo}
              onChange={(e) => setDraft({ ...draft, napTo: e.target.value })}
            />
          </Field>
        </div>
      )}
      <Field label={t('reports.activities')}>
        <TextInput
          value={draft.activities}
          onChange={(e) => setDraft({ ...draft, activities: e.target.value })}
          placeholder={t('reports.activityPlaceholder')}
        />
      </Field>
      <Field label={t('reports.mood')}>
        <ChipRow wrap>
          {MOODS.map((m) => (
            <Chip
              key={m}
              active={draft.mood === m}
              onClick={() => setDraft({ ...draft, mood: m })}
            >
              {moodLabel(m)}
            </Chip>
          ))}
        </ChipRow>
      </Field>
      <Field label={t('reports.note')}>
        <TextArea
          value={draft.note}
          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
          placeholder={t('reports.notePlaceholder')}
          rows={2}
        />
        <VoiceNoteButton
          onText={(txt) =>
            setDraft({
              ...draft,
              note: (draft.note ? draft.note + ' ' : '') + txt,
            })
          }
        />
      </Field>
    </div>
  )
}
