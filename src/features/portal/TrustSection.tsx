import { useQuery } from '@tanstack/react-query'
import { Card } from '../../components/ui/Card'
import { useT } from '../../i18n'
import { formatDateTimeAr } from '../../lib/format'
import * as api from './api'

export function TrustSection({ token }: { token: string }) {
  const t = useT()
  const views = useQuery({
    queryKey: ['portal-photo-views', token],
    queryFn: () => api.fetchPhotoViews(token),
  })
  const rows = views.data ?? []
  return (
    <section className="space-y-2">
      <Card className="space-y-1">
        <p className="font-bold">{t('portal.trustTitle')}</p>
        <p className="text-sm text-muted">{t('portal.trustLine1')}</p>
        <p className="text-sm text-muted">{t('portal.trustLine2')}</p>
        <p className="text-sm text-muted">{t('portal.trustLine3')}</p>
      </Card>
      {rows.length > 0 && (
        <Card className="space-y-1">
          <p className="font-bold">{t('portal.viewsTitle')}</p>
          {rows.slice(0, 10).map((v, i) => (
            <p key={i} className="text-sm text-muted">
              {v.child_name} — {v.is_self
                ? t('portal.viewSelf')
                : v.viewer_kind === 'staff'
                  ? t('portal.viewStaff')
                  : t('portal.viewGuardian')} — {formatDateTimeAr(v.created_at)}
            </p>
          ))}
        </Card>
      )}
    </section>
  )
}
