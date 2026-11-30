import { Printer } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/toast'
import { useT } from '../../i18n'
import type { AteAmount, MealKind, Mood } from '../../types/database'
import { openPrintDocument } from '../../lib/printDoc'
import { DraftForm } from './DraftForm'
import type { DraftState } from './ReportsPage'

export interface EditSheetPrintInfo {
  nurseryName: string
  logoUrl: string | null
  brandColor: string | null
}

interface EditSheetProps {
  editChild: { id: string; name: string } | null
  onClose: () => void
  editDraft: DraftState
  setEditDraft: (d: DraftState) => void
  napEnabled: boolean
  mealLabel: (m: MealKind) => string
  ateLabel: (a: AteAmount) => string
  moodLabel: (m: Mood) => string
  savePending: boolean
  onSave: (childId: string, draft: DraftState) => Promise<void>
  printInfo: EditSheetPrintInfo | null
  date: string
}

export function EditSheet({
  editChild,
  onClose,
  editDraft,
  setEditDraft,
  napEnabled,
  mealLabel,
  ateLabel,
  moodLabel,
  savePending,
  onSave,
  printInfo,
  date,
}: EditSheetProps) {
  const t = useT()
  const showToast = useToast()

  return (
    <Sheet
      open={Boolean(editChild)}
      onClose={onClose}
      title={editChild ? t('reports.editChild', { name: editChild.name }) : ''}
      footer={
        <div className="flex gap-2">
        <Button
          full
          disabled={savePending}
          onClick={async () => {
            if (!editChild) return
            try {
              await onSave(editChild.id, editDraft)
              onClose()
            } catch (err) {
              // X2 (3A-378): الورقة اتفتحت والطفل حاضر، واتسجّل غايب
              // أثناء التعديل — الرفض برسالة واضحة بدل صمت.
              if (err instanceof Error && err.message === 'queued_offline') {
                showToast(t('reports.savedOffline'))
                onClose()
              } else {
                showToast(
                  err instanceof Error && err.message === 'report_for_absent_child'
                    ? t('reports.reportAbsentBlocked')
                    : t('common.errorGeneric'),
                  'error',
                )
              }
            }
          }}
        >
          {t('common.save')}
        </Button>
        <Button
          variant="soft"
          onClick={() => {
            if (!editChild || !printInfo) return
            const mealRows = (Object.keys(editDraft.meals) as MealKind[]).map(
              (m) => ({
                label: mealLabel(m),
                value: ateLabel(editDraft.meals[m]),
              }),
            )
            const opened = openPrintDocument({
              nurseryName: printInfo.nurseryName,
              logoUrl: printInfo.logoUrl,
              brandColor: printInfo.brandColor,
              title: t('reports.printTitle', { name: editChild.name }),
              meta: date,
              sections: [
                {
                  type: 'kv',
                  rows: [
                    ...mealRows,
                    {
                      label: t('reports.nap'),
                      value: editDraft.napSlept
                        ? t('reports.quickSlept')
                        : t('reports.quickNoSleep'),
                    },
                    {
                      label: t('reports.mood'),
                      value: editDraft.mood ? moodLabel(editDraft.mood) : '—',
                    },
                  ],
                },
                ...(editDraft.activities.trim()
                  ? [{ type: 'text' as const, text: editDraft.activities.trim() }]
                  : []),
                ...(editDraft.note.trim()
                  ? [{ type: 'text' as const, text: editDraft.note.trim() }]
                  : []),
              ],
              footerNote: t('pub.poweredBy'),
            })
            if (!opened) showToast(t('common.errorGeneric'), 'error')
          }}
        >
          <Printer size={16} />
          {t('reports.printReport')}
        </Button>
        </div>
      }
    >
      <DraftForm
        draft={editDraft}
        setDraft={setEditDraft}
        napEnabled={napEnabled}
        mealLabel={mealLabel}
        ateLabel={ateLabel}
        moodLabel={moodLabel}
      />
    </Sheet>
  )
}
