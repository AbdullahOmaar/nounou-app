import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/ui/Button'
import { Field, Select, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { InvoiceLineType } from '../../../types/database'

const LINE_TYPES: InvoiceLineType[] = ['base', 'discount', 'adjustment', 'bus', 'extra']

export function AddLineSheet({
  open,
  onClose,
  lineType,
  lineLabel,
  lineAmount,
  setLineType,
  setLineLabel,
  setLineAmount,
  lineTypeLabel,
  onSave,
  savePending,
}: {
  open: boolean
  onClose: () => void
  lineType: InvoiceLineType
  lineLabel: string
  lineAmount: string
  setLineType: Dispatch<SetStateAction<InvoiceLineType>>
  setLineLabel: Dispatch<SetStateAction<string>>
  setLineAmount: Dispatch<SetStateAction<string>>
  lineTypeLabel: (type: InvoiceLineType) => string
  onSave: () => void
  savePending: boolean
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('invoices.addLine')}
      footer={
        <Button onClick={onSave} disabled={savePending} full>
          {t('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={t('invoices.lineType')}>
          <Select
            value={lineType}
            onChange={(e) => setLineType(e.target.value as InvoiceLineType)}
          >
            {LINE_TYPES.map((lt) => (
              <option key={lt} value={lt}>
                {lineTypeLabel(lt)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('invoices.lineLabel')}>
          <TextInput value={lineLabel} onChange={(e) => setLineLabel(e.target.value)} />
        </Field>
        <Field label={t('common.amount')}>
          <TextInput
            type="number"
            inputMode="decimal"
            value={lineAmount}
            onChange={(e) => setLineAmount(e.target.value)}
          />
        </Field>
      </div>
    </Sheet>
  )
}
