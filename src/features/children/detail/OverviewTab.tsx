import { Link2, Plus, Trash2 } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { useToast } from '../../../components/ui/toast'
import { useT } from '../../../i18n'
import { waLink } from '../../../lib/format'
import type {
  ChildRow,
  GuardianAccessTokenRow,
  PickupPersonRow,
  PickupRelation,
} from '../../../types/database'
import type { ChildBundle } from '../api'
import type { useChildMutations } from '../hooks'
import * as portalApi from '../../portal/api'

export function OverviewTab({
  child,
  guardians,
  pickupPersons,
  payer,
  activeToken,
  freshLink,
  onFreshLink,
  canManage,
  isOwner,
  hasSettings,
  mutations,
  nurseryId,
  onTokensRefetch,
  relationLabel,
  onAddGuardian,
  onAddPickup,
}: {
  child: ChildRow
  guardians: ChildBundle['guardians']
  pickupPersons: PickupPersonRow[]
  payer: ChildBundle['guardians'][number] | undefined
  activeToken: GuardianAccessTokenRow | undefined
  freshLink: string | null
  onFreshLink: (url: string) => void
  canManage: boolean
  isOwner: boolean
  hasSettings: boolean
  mutations: ReturnType<typeof useChildMutations>
  nurseryId: string
  onTokensRefetch: () => void
  relationLabel: (r: PickupRelation) => string
  onAddGuardian: () => void
  onAddPickup: () => void
}) {
  const t = useT()
  const showToast = useToast()

  return (
    <div className="flex flex-col gap-4">
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="type-section">{t('children.guardians')}</h2>
          {canManage && (
            <Button variant="ghost" size="sm" onClick={onAddGuardian}>
              <Plus size={16} />
              {t('children.addGuardian')}
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {guardians.map((g) => (
            <Card key={g.id} className="flex items-center justify-between py-3">
              <div>
                <div className="type-body">
                  {g.full_name}
                  {g.is_payer && (
                    <span className="type-badge text-good-text"> • {t('children.isPayer')}</span>
                  )}
                </div>
                <div className="type-badge text-muted" dir="ltr">
                  {g.phone}
                </div>
              </div>
              {canManage && guardians.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    void mutations.removeGuardian.mutateAsync({
                      guardianId: g.id,
                      childId: child.id,
                    })
                  }
                  aria-label={t('common.delete')}
                >
                  <Trash2 size={16} />
                </Button>
              )}
            </Card>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="type-section">{t('children.pickupPersons')}</h2>
          {canManage && (
            <Button variant="ghost" size="sm" onClick={onAddPickup}>
              <Plus size={16} />
              {t('children.addPickupPerson')}
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {pickupPersons.map((p) => (
            <Card key={p.id} className="flex items-center justify-between py-3">
              <div>
                <div className="type-body">{p.full_name}</div>
                <div className="type-badge text-muted">
                  {relationLabel(p.relation)}
                  {p.phone ? ` — ${p.phone}` : ''}
                </div>
              </div>
              {canManage && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void mutations.deletePickup.mutateAsync(p.id)}
                  aria-label={t('common.delete')}
                >
                  <Trash2 size={16} />
                </Button>
              )}
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="type-section mb-2">{t('children.portalLink')}</h2>
        <Card>
          <p className="type-badge text-muted mb-2">{t('children.portalLinkHint')}</p>
          {activeToken ? (
            <div className="flex items-center justify-between">
              <span className="type-body text-good-text">
                {t('children.linkActive')} —{' '}
                {t('children.linkExpires', { date: activeToken.expires_at.slice(0, 10) })}
              </span>
              {canManage && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void portalApi.revokeToken(activeToken.id).then(() => onTokensRefetch())}
                >
                  {t('children.revokeLink')}
                </Button>
              )}
            </div>
          ) : canManage && payer ? (
            <Button
              onClick={async () => {
                const url = await portalApi.issueToken(
                  nurseryId,
                  payer.id,
                  null,
                )
                onFreshLink(url)
                onTokensRefetch()
              }}
            >
              <Link2 size={16} />
              {t('children.issueLink')}
            </Button>
          ) : null}
          {freshLink && (
            <div className="flex gap-2 mt-3 flex-wrap">
              <Button
                size="sm"
                variant="soft"
                onClick={async () => {
                  await navigator.clipboard.writeText(freshLink)
                  showToast(t('common.copied'))
                }}
              >
                {t('children.copyLink')}
              </Button>
              {payer && waLink(payer.phone) && (
                <a
                  href={`${waLink(payer.phone)}?text=${encodeURIComponent(freshLink)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button size="sm" variant="soft">
                    {t('children.sendWhatsapp')}
                  </Button>
                </a>
              )}
            </div>
          )}
        </Card>
      </section>

      {isOwner && hasSettings && (
        <p className="type-badge text-muted">
          {t('children.enrolledOn', { date: child.created_at.slice(0, 10) })}
        </p>
      )}
    </div>
  )
}
