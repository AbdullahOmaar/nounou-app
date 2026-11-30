import { Camera } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Field, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { DayChild } from '../api'

export function PickupSheet({
  pickupChild,
  codeEnabled,
  showSendCode,
  pickupCode,
  codeError,
  sendingCode,
  onClose,
  onCodeChange,
  onSendCode,
  onConfirmPickup,
}: {
  pickupChild: DayChild | null
  codeEnabled: boolean
  showSendCode: boolean
  pickupCode: string
  codeError: boolean
  sendingCode: boolean
  onClose: () => void
  onCodeChange: (value: string) => void
  onSendCode: () => void
  onConfirmPickup: (
    personId: string | null,
    isGuardian: boolean,
    guardianId?: string | null,
  ) => void
}) {
  const t = useT()
  return (
    <Sheet
      open={Boolean(pickupChild)}
      onClose={onClose}
      title={
        pickupChild
          ? t('attendance.pickupSheetTitle', { name: pickupChild.child.full_name })
          : ''
      }
    >
      {pickupChild && (
        <div className="flex flex-col gap-3">
          <p className="type-secondary text-muted">{t('attendance.pickupSheetHint')}</p>
          {codeEnabled && (
            <Field label={t('attendance.pickupCodeLabel')}>
              <TextInput
                dir="ltr"
                inputMode="numeric"
                value={pickupCode}
                onChange={(e) => onCodeChange(e.target.value)}
                placeholder="------"
              />
              {codeError && (
                <span className="type-badge text-bad-text">
                  {t('attendance.pickupCodeWrong')}
                </span>
              )}
            </Field>
          )}
          {showSendCode && (
            <Button variant="ghost" disabled={sendingCode} onClick={onSendCode}>
              {t('attendance.sendCodeWhatsapp')}
            </Button>
          )}
          {pickupChild.guardians.map((g) => (
            <Button
              key={g.id}
              variant="soft"
              className="justify-start"
              onClick={() => onConfirmPickup(null, true, g.id)}
            >
              {g.full_name}
              <span className="type-badge text-good-text">
                {t('attendance.pickupGuardianBadge')}
              </span>
            </Button>
          ))}
          {pickupChild.pickupPersons.length === 0 && pickupChild.guardians.length === 0 ? (
            <p className="type-secondary text-bad-text">
              {t('attendance.noPickupPersons')}
            </p>
          ) : (
            pickupChild.pickupPersons.map((p) => (
              <Button
                key={p.id}
                variant="soft"
                className="justify-start"
                onClick={() => onConfirmPickup(p.id, false)}
              >
                <Camera size={16} className="hidden" />
                {p.full_name}
                <span className="type-badge text-muted">
                  {p.relation === 'father'
                    ? t('children.relFather')
                    : p.relation === 'mother'
                      ? t('children.relMother')
                      : p.relation === 'grandparent'
                        ? t('children.relGrandparent')
                        : p.relation === 'driver'
                          ? t('children.relDriver')
                          : t('children.relOther')}
                </span>
              </Button>
            ))
          )}
        </div>
      )}
    </Sheet>
  )
}
