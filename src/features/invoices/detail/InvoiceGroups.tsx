import { ChevronDown } from 'lucide-react'
import type { InvoiceListItem } from '../api'
import { InvoiceRow } from './InvoiceRow'

export function InvoiceGroups({
  groups,
  paidOpen,
  onTogglePaid,
  onOpen,
}: {
  groups: { key: string; label: string; items: InvoiceListItem[] }[]
  paidOpen: boolean
  onTogglePaid: () => void
  onOpen: (inv: InvoiceListItem) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <section key={g.key}>
          {g.key === 'paid' ? (
            <button
              type="button"
              className="flex w-full items-center justify-between mb-2 cursor-pointer bg-transparent border-0 p-0"
              onClick={onTogglePaid}
              aria-expanded={paidOpen}
            >
              <span className="type-section">{g.label}</span>
              <span className="flex items-center gap-1 type-badge text-muted">
                {g.items.length}
                <ChevronDown size={16} className={paidOpen ? 'rotate-180' : undefined} />
              </span>
            </button>
          ) : (
            <div className="flex items-center justify-between mb-2">
              <h2 className="type-section">{g.label}</h2>
              <span className="type-badge text-muted">{g.items.length}</span>
            </div>
          )}
          {(g.key !== 'paid' || paidOpen) && (
            <div className="flex flex-col gap-2">
              {g.items.map((inv) => (
                <InvoiceRow key={inv.id} inv={inv} onOpen={onOpen} />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
