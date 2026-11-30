import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Field, Select, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { PickupRelation } from '../../../types/database'
import { RELATIONS } from './relations'

export function PickupSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  onSubmit: (input: {
    full_name: string
    relation: PickupRelation
    phone: string | null
  }) => Promise<void>
}) {
  const t = useT()
  const [name, setName] = useState('')
  const [relation, setRelation] = useState<PickupRelation>('other')
  const [phone, setPhone] = useState('')
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('children.addPickupPerson')}
      footer={
        <Button
          full
          disabled={name.trim().length < 2}
          onClick={() =>
            void onSubmit({
              full_name: name,
              relation,
              phone: phone.trim() || null,
            })
          }
        >
          {t('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={t('children.pickupName')}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('children.relation')}>
          <Select
            value={relation}
            onChange={(e) => setRelation(e.target.value as PickupRelation)}
          >
            {RELATIONS.map((r) => (
              <option key={r} value={r}>
                {r === 'father'
                  ? t('children.relFather')
                  : r === 'mother'
                    ? t('children.relMother')
                    : r === 'grandparent'
                      ? t('children.relGrandparent')
                      : r === 'driver'
                        ? t('children.relDriver')
                        : t('children.relOther')}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('common.phone')}>
          <TextInput
            type="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
      </div>
    </Sheet>
  )
}
