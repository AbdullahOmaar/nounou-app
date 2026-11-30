import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { Chip, ChipRow } from '../../../components/ui/form'
import { EmptyState } from '../../../components/ui/EmptyState'
import { LoadingState } from '../../../components/ui/states'
import { useT } from '../../../i18n'
import type { BusDirection } from '../../../types/database'
import type { BusListBundle } from '../api'
import { BusLiveCard } from '../BusLiveCard'
import { DayHero } from './DayHero'
import { EntryRow } from './EntryRow'
import type { HandoverEntry, SetEntryStatusArgs } from './types'

export function DayListTab({
  direction,
  onDirection,
  isPending,
  entries,
  canBus,
  routeName,
  supervisorName,
  listId,
  onSetStatus,
  onHandover,
  onCloseTrip,
}: {
  direction: BusDirection
  onDirection: (d: BusDirection) => void
  isPending: boolean
  entries: BusListBundle['entries']
  canBus: boolean
  routeName: string
  supervisorName: string | undefined
  listId: string | undefined
  onSetStatus: (args: SetEntryStatusArgs) => void
  onHandover: (entry: HandoverEntry) => void
  onCloseTrip: () => void
}) {
  const t = useT()
  const doneCount = entries.filter((e) => e.status !== 'pending').length
  return (
    <>
      <ChipRow>
        <Chip active={direction === 'to_nursery'} onClick={() => onDirection('to_nursery')}>
          {t('bus.morningList')}
        </Chip>
        <Chip active={direction === 'to_home'} onClick={() => onDirection('to_home')}>
          {t('bus.eveningList')}
        </Chip>
      </ChipRow>
      {isPending ? (
        <LoadingState />
      ) : entries.length === 0 ? (
        <EmptyState title={t('bus.emptyList')} />
      ) : (
        <>
          {/* هوية نونو — الموجة 3: بطاقة حالة كحلية + أطفال الخط كمجموعة */}
          <DayHero
            routeName={routeName}
            direction={direction}
            supervisorName={supervisorName}
            doneCount={doneCount}
            total={entries.length}
          />
          {canBus && listId && (
            <BusLiveCard listId={listId} routeName={routeName} />
          )}
          <Card className="p-0 overflow-hidden">
            <div className="type-section px-4 pt-3 pb-1">
              {t('bus.routeChildren')} ({entries.length})
            </div>
            <div className="divide-y divide-border">
              {entries.map((e) => (
                <EntryRow
                  key={e.id}
                  entry={e}
                  direction={direction}
                  canBus={canBus}
                  onSetStatus={onSetStatus}
                  onHandover={onHandover}
                />
              ))}
            </div>
          </Card>
        </>
      )}
      {canBus && entries.length > 0 && (
        <Button full onClick={onCloseTrip}>
          {t('bus.closeTrip')}
        </Button>
      )}
    </>
  )
}
