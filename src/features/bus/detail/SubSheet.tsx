import { Button } from '../../../components/ui/Button'
import { Field, Select, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { ChildRow } from '../../../types/database'

export function SubSheet({
  open,
  onClose,
  subChild,
  onSubChild,
  allChildren,
  subFee,
  onSubFee,
  savePending,
  onSave,
}: {
  open: boolean
  onClose: () => void
  subChild: string
  onSubChild: (v: string) => void
  allChildren: ChildRow[] | undefined
  subFee: string
  onSubFee: (v: string) => void
  savePending: boolean
  onSave: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('bus.addSubscriber')}
      footer={
        <Button
          full
          disabled={!subChild || savePending}
          onClick={onSave}
        >
          {t('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={t('children.title')}>
          <Select value={subChild} onChange={(e) => onSubChild(e.target.value)}>
            <option value="">—</option>
            {(allChildren ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('bus.monthlyFee')}>
          <TextInput
            type="number"
            inputMode="decimal"
            value={subFee}
            onChange={(e) => onSubFee(e.target.value)}
          />
        </Field>
      </div>
    </Sheet>
  )
}
