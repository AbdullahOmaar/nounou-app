import { Button } from '../../../components/ui/Button'
import { Field, Select, TextInput } from '../../../components/ui/form'
import { Sheet } from '../../../components/ui/Sheet'
import { useT } from '../../../i18n'
import type { MemberListItem } from '../../settings/api'

export function RouteSheet({
  open,
  onClose,
  routeName,
  onRouteName,
  routeSupervisor,
  onRouteSupervisor,
  members,
  savePending,
  onSave,
}: {
  open: boolean
  onClose: () => void
  routeName: string
  onRouteName: (v: string) => void
  routeSupervisor: string
  onRouteSupervisor: (v: string) => void
  members: MemberListItem[] | undefined
  savePending: boolean
  onSave: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('bus.addRoute')}
      footer={
        <Button
          full
          disabled={!routeName.trim() || savePending}
          onClick={onSave}
        >
          {t('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={t('bus.routeName')}>
          <TextInput
            value={routeName}
            onChange={(e) => onRouteName(e.target.value)}
            placeholder={t('bus.routeNamePlaceholder')}
          />
        </Field>
        <Field label={t('bus.supervisor')}>
          <Select
            value={routeSupervisor}
            onChange={(e) => onRouteSupervisor(e.target.value)}
          >
            <option value="">{t('bus.noSupervisor')}</option>
            {(members ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.display_name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Sheet>
  )
}
