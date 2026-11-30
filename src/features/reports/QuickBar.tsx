import { useT } from '../../i18n'
import { Chip, ChipRow } from '../../components/ui/form'
import type { AteAmount } from '../../types/database'
import type { DraftState } from './ReportsPage'

/**
 * قالب الـ3 نقرات (4.1): نقرة واحدة لكل بُعد (أكل/نوم/مزاج)
 * تُطبَّق على الفصل كله — بدل ١٠+ نقرات في النموذج الكامل تحتها.
 */
export function QuickBar({
  draft,
  setDraft,
}: {
  draft: DraftState
  setDraft: (d: DraftState) => void
}) {
  const t = useT()
  const allMeals = (ate: AteAmount) => ({
    breakfast: ate,
    snack: ate,
    lunch: ate,
  })
  return (
    <div className="flex flex-col gap-2 mb-3 rounded-2xl bg-soft p-3">
      <div className="type-secondary">{t('reports.quickTitle')}</div>
      <ChipRow>
        <Chip
          active={draft.meals.lunch === 'all'}
          onClick={() => setDraft({ ...draft, meals: allMeals('all') })}
        >
          {t('reports.quickAteAll')}
        </Chip>
        <Chip
          active={draft.meals.lunch === 'some'}
          onClick={() => setDraft({ ...draft, meals: allMeals('some') })}
        >
          {t('reports.quickAteSome')}
        </Chip>
        <Chip
          active={draft.meals.lunch === 'none'}
          onClick={() => setDraft({ ...draft, meals: allMeals('none') })}
        >
          {t('reports.quickAteNone')}
        </Chip>
      </ChipRow>
      <ChipRow>
        <Chip
          active={draft.napSlept}
          onClick={() => setDraft({ ...draft, napSlept: true })}
        >
          {t('reports.quickSlept')}
        </Chip>
        <Chip
          active={!draft.napSlept}
          onClick={() => setDraft({ ...draft, napSlept: false })}
        >
          {t('reports.quickNoSleep')}
        </Chip>
      </ChipRow>
      <ChipRow>
        <Chip
          active={draft.mood === 'happy'}
          onClick={() => setDraft({ ...draft, mood: 'happy' })}
        >
          {t('reports.moodHappy')}
        </Chip>
        <Chip
          active={draft.mood === 'calm'}
          onClick={() => setDraft({ ...draft, mood: 'calm' })}
        >
          {t('reports.moodCalm')}
        </Chip>
        <Chip
          active={draft.mood === 'tired'}
          onClick={() => setDraft({ ...draft, mood: 'tired' })}
        >
          {t('reports.moodTired')}
        </Chip>
      </ChipRow>
    </div>
  )
}
