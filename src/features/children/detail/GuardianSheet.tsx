import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Field, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'

export function GuardianSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  onSubmit: (input: {
    full_name: string
    phone: string
    relation: string | null
    is_payer: boolean
  }) => Promise<void>
}) {
  const t = useT()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [isPayer, setIsPayer] = useState(false)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('children.addGuardian')}
      footer={
        <Button
          full
          disabled={name.trim().length < 2 || phone.trim().length < 10}
          onClick={() =>
            void onSubmit({ full_name: name, phone, relation: null, is_payer: isPayer })
          }
        >
          {t('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={t('children.guardianName')}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('children.guardianPhone')}>
          <TextInput
            type="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isPayer}
            onChange={(e) => setIsPayer(e.target.checked)}
            className="w-5 h-5 accent-[var(--color-primary)]"
          />
          <span className="type-body">{t('children.isPayer')}</span>
        </label>
      </div>
    </Sheet>
  )
}
