import { OctagonX } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Sheet } from '../../../components/ui/Sheet'
import { Field, FormError, TextInput } from '../../../components/ui/form'
import { useT } from '../../../i18n'

export function IssueSheet({
  open,
  onClose,
  period,
  dueDate,
  onDueDateChange,
  issuePending,
  onIssue,
  onStopIssue,
  issueResult,
  issueError,
}: {
  open: boolean
  onClose: () => void
  period: string
  dueDate: string
  onDueDateChange: (v: string) => void
  issuePending: boolean
  onIssue: () => void
  onStopIssue: () => void
  issueResult: string | null
  issueError: string | null
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('invoices.issueTitle', { period })}
      footer={
        <div className="flex gap-2">
          <Button onClick={onIssue} disabled={issuePending} full>
            {issuePending ? t('invoices.issuing') : t('invoices.issueNow')}
          </Button>
          {issuePending && (
            <Button variant="soft" onClick={onStopIssue}>
              <OctagonX size={16} />
              {t('common.stop')}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="type-secondary text-muted">{t('invoices.issueHint')}</p>
        <Field label={t('invoices.dueDate')}>
          <TextInput
            type="date"
            value={dueDate}
            onChange={(e) => onDueDateChange(e.target.value)}
          />
        </Field>
        {issueResult && (
          <p className="type-body text-good-text bg-good-soft rounded-xl px-3 py-2">
            {issueResult}
          </p>
        )}
        {issueError && <FormError message={issueError} />}
      </div>
    </Sheet>
  )
}
