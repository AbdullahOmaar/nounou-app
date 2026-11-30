import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { useT } from '../../../i18n'
import { useLocale } from '../../../i18n/locale'
import { fmtPeriod } from '../../../i18n/format'

export function PeriodNavigator({
  period,
  onShift,
}: {
  period: string
  onShift: (delta: number) => void
}) {
  const t = useT()
  const locale = useLocale()
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="soft"
        size="sm"
        aria-label={t('invoices.prevMonth')}
        onClick={() => onShift(-1)}
      >
        <ChevronRight size={18} className={locale === 'ar' ? undefined : 'rotate-180'} />
      </Button>
      <span className="type-section whitespace-nowrap">{fmtPeriod(period)}</span>
      <Button
        variant="soft"
        size="sm"
        aria-label={t('invoices.nextMonth')}
        onClick={() => onShift(1)}
      >
        <ChevronLeft size={18} className={locale === 'ar' ? undefined : 'rotate-180'} />
      </Button>
    </div>
  )
}
