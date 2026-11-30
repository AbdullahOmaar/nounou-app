import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useT } from '../../i18n'
import type { AteAmount, MealKind, Mood } from '../../types/database'
import { DraftForm } from './DraftForm'
import { QuickBar } from './QuickBar'
import type { DraftState } from './ReportsPage'

/**
 * بطاقة التعبئة الجماعية: قالب الـ3 نقرات + النموذج الكامل + زر «طبّق على الكل»
 * + زر الإيقاف أثناء الحفظ. سحب حرفي من ReportsPage.
 * الاستبدالات عن الأصل: جسم onClick (حلقة الحفظ الجماعي) ← onApply (تبقى في
 * الصفحة: تحتاج saveReport + presentChildren + bulkStopRef + التنبيهات)،
 * وonClick زر الإيقاف ← onStop، واسم الفصل/تفعيل القيلولة ← props
 * (className / napEnabled)، وحالة الحفظ/عدد الحاضرين ← savePending / presentCount.
 */
export function BulkCard({
  draft,
  setDraft,
  className,
  napEnabled,
  mealLabel,
  ateLabel,
  moodLabel,
  savePending,
  presentCount,
  bulkSaving,
  onApply,
  onStop,
}: {
  draft: DraftState
  setDraft: (d: DraftState) => void
  className: string
  napEnabled: boolean
  mealLabel: (m: MealKind) => string
  ateLabel: (a: AteAmount) => string
  moodLabel: (m: Mood) => string
  savePending: boolean
  presentCount: number
  bulkSaving: boolean
  onApply: () => Promise<void>
  onStop: () => void
}) {
  const t = useT()
  return (
    <Card>
      <h2 className="type-section mb-1">
        {t('reports.bulkTitle', { class: className })}
      </h2>
      <p className="type-badge text-muted mb-3">{t('reports.bulkHint')}</p>
      <QuickBar draft={draft} setDraft={setDraft} />
      <DraftForm
        draft={draft}
        setDraft={setDraft}
        napEnabled={napEnabled}
        mealLabel={mealLabel}
        ateLabel={ateLabel}
        moodLabel={moodLabel}
      />
      <Button
        className="mt-3"
        full
        disabled={savePending || presentCount === 0}
        onClick={onApply}
      >
        {t('reports.applyToAll')}
      </Button>
      {presentCount === 0 && (
        <p className="type-badge text-muted mt-2">{t('reports.noPresentHint')}</p>
      )}
      {bulkSaving && (
        <Button variant="soft" className="mt-2" full onClick={onStop}>
          {t('common.stop')}
        </Button>
      )}
    </Card>
  )
}
