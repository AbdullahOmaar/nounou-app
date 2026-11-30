import { TextInput } from '../../../components/ui/form'
import { useT } from '../../../i18n'
import { fmtWeekdayDate } from '../../../lib/format'

export function DayHeader({
  className,
  date,
  search,
  onSearchChange,
}: {
  className: string
  date: string
  search: string
  onSearchChange: (value: string) => void
}) {
  const t = useT()
  return (
    <>
      {/* هوية نونو — الموجة 1: ترويسة الفصل + شريحة التاريخ الكامل
          (يوم الأسبوع + التاريخ من إصلاح الإنتاج D1/D8 — مثبّت على القاهرة) */}
      <div className="flex items-center justify-between">
        <h1 className="type-title">{className}</h1>
        <span className="type-badge bg-soft text-primary rounded-full px-2.5 py-1">
          {fmtWeekdayDate(date)}
        </span>
      </div>

      <div className="relative flex-1">
        <TextInput
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('attendance.searchPlaceholder')}
        />
      </div>
    </>
  )
}
