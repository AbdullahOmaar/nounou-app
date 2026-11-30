import { DangerConfirmSheet } from '../../../components/ui/DangerConfirmSheet'
import { useT } from '../../../i18n'

export function DeleteConfirmSheet({
  open,
  onClose,
  entityName,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  entityName: string
  onConfirm: () => void
}) {
  const t = useT()
  return (
    <DangerConfirmSheet
      open={open}
      onClose={onClose}
      title={t('common.delete')}
      entityName={entityName}
      lines={[t('announcements.deleteConfirm')]}
      mode="delete"
      confirmLabel={t('common.delete')}
      onConfirm={onConfirm}
    />
  )
}
