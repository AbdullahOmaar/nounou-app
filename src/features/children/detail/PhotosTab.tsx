import { LoadingState } from '../../../components/ui/states'
import { useT } from '../../../i18n'
import type { ChildPhotoRow } from '../../../types/database'

export function PhotosTab({
  isPending,
  photos,
}: {
  isPending: boolean
  photos: (ChildPhotoRow & { url: string | null })[] | undefined
}) {
  const t = useT()
  if (isPending) return <LoadingState />
  if ((photos ?? []).length === 0)
    return <p className="type-secondary text-muted">{t('reports.noPhotosYet')}</p>
  return (
    <div className="grid grid-cols-3 gap-2">
      {(photos ?? []).map((p) =>
        p.url ? (
          <img
            key={p.id}
            src={p.url}
            alt={p.caption ?? ''}
            className="w-full aspect-square object-cover rounded-2xl"
            loading="lazy"
          />
        ) : (
          <div key={p.id} className="w-full aspect-square rounded-2xl bg-soft" />
        ),
      )}
    </div>
  )
}
