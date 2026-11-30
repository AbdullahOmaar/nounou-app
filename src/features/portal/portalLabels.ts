import { useT } from '../../i18n'

// ترجمات أقسام التقرير — على مستوى الوحدة لتشاركها بطاقة اليوم
// (DaySection) وبطاقة نونا الصوتية وخط اليوم (PortalDayHero)
export type TranslateFn = ReturnType<typeof useT>
export function mealLabel(t: TranslateFn, m: string): string {
  return m === 'breakfast'
    ? t('reports.mealBreakfast')
    : m === 'snack'
      ? t('reports.mealSnack')
      : t('reports.mealLunch')
}
export function ateLabel(t: TranslateFn, a: string): string {
  return a === 'all'
    ? t('reports.ateAll')
    : a === 'most'
      ? t('reports.ateMost')
      : a === 'some'
        ? t('reports.ateSome')
        : t('reports.ateNone')
}
export function moodLabel(t: TranslateFn, m: string): string {
  return m === 'happy'
    ? t('reports.moodHappy')
    : m === 'calm'
      ? t('reports.moodCalm')
      : m === 'sad'
        ? t('reports.moodSad')
        : m === 'tired'
          ? t('reports.moodTired')
          : t('reports.moodSick')
}
