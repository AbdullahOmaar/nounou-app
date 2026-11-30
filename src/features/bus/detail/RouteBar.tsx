import { Plus } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Chip, ChipRow } from '../../../components/ui/form'
import { useT } from '../../../i18n'
import type { BusRouteRow } from '../../../types/database'

export function RouteBar({
  routes,
  activeRouteId,
  canBus,
  onSelect,
  onAddRoute,
}: {
  routes: BusRouteRow[]
  activeRouteId: string
  canBus: boolean
  onSelect: (id: string) => void
  onAddRoute: () => void
}) {
  const t = useT()
  return (
    <div className="flex items-center gap-2">
      <ChipRow>
        {routes.map((r) => (
          <Chip
            key={r.id}
            active={activeRouteId === r.id}
            onClick={() => onSelect(r.id)}
          >
            {r.name}
          </Chip>
        ))}
      </ChipRow>
      {canBus && (
        <Button size="sm" variant="soft" onClick={onAddRoute}>
          <Plus size={16} />
          {t('bus.addRoute')}
        </Button>
      )}
    </div>
  )
}
