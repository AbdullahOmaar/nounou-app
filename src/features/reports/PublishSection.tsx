import { useState } from 'react'
import { Send } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { ConfirmSheet } from '../../components/ui/ConfirmSheet'
import { useT } from '../../i18n'
import type { PresentChildRef } from './publishLogic'

/**
 * زر النشر الجماعي + ورقة تأكيده: يظهر فقط عند وجود تقارير غير منشورة،
 * وينبّه بأسماء الحاضرين بلا تقرير قبل التأكيد (3A-374/W2).
 * الاستبدالات عن الأصل في ReportsPage: publish.mutateAsync() ← onPublish،
 * وحالة publishOpen انتقلت لداخل المكوّن (لا يستخدمها غير هذين الكتلتين).
 */
export function PublishSection({
  canReports,
  unpublishedCount,
  missingReports,
  onPublish,
}: {
  canReports: boolean
  unpublishedCount: number
  missingReports: PresentChildRef[]
  onPublish: () => Promise<void>
}) {
  const t = useT()
  const [publishOpen, setPublishOpen] = useState(false)

  return (
    <>
      {canReports && unpublishedCount > 0 && (
        <Button full onClick={() => setPublishOpen(true)}>
          <Send size={18} />
          {t('reports.publish')}
        </Button>
      )}

      <ConfirmSheet
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={t('reports.publish')}
        body={
          t('reports.publishConfirm', { count: unpublishedCount }) +
          (missingReports.length > 0
            ? ' ' +
              t('reports.publishMissingWarning', {
                count: missingReports.length,
                names: missingReports.map((c) => c.name).join(', '),
              })
            : '')
        }
        confirmLabel={
          missingReports.length > 0 ? t('reports.publishAnyway') : t('reports.publish')
        }
        onConfirm={async () => {
          await onPublish()
          setPublishOpen(false)
        }}
      />
    </>
  )
}
