import { TriangleAlert } from 'lucide-react'
import { Card } from '../../../components/ui/Card'
import { useT } from '../../../i18n'
import type { ChildHealthProfileRow } from '../../../types/database'

export function AllergyAlert({ health }: { health: ChildHealthProfileRow | null }) {
  const t = useT()
  if (!health || (health.allergies.length === 0 && !health.emergency_notes))
    return null
  return (
    <Card className="border-e-4 border-bad-text">
      <div className="flex items-center gap-2 text-bad-text">
        <TriangleAlert size={18} />
        <span className="type-section">{t('children.allergyTitle')}</span>
      </div>
      <div className="flex flex-col gap-1 mt-2">
        {health.allergies.map((a, i) => (
          <p key={i} className="type-body">
            {a.name}
            {a.severity ? ` — ${a.severity}` : ''}
            {a.notes ? ` — ${a.notes}` : ''}
          </p>
        ))}
        {health.emergency_notes && (
          <p className="type-body">{health.emergency_notes}</p>
        )}
      </div>
    </Card>
  )
}
