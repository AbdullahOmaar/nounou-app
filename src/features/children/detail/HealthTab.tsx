import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { Field, TextArea, TextInput } from '../../../components/ui/form'
import { useT } from '../../../i18n'
import type {
  AllergyEntry,
  ChildHealthProfileRow,
  MedicationScheduleRow,
} from '../../../types/database'
import type { useChildMutations } from '../hooks'

export function HealthTab({
  childId,
  health,
  medications,
  canManage,
  mutations,
}: {
  childId: string
  health: ChildHealthProfileRow | null
  medications: MedicationScheduleRow[]
  canManage: boolean
  mutations: ReturnType<typeof useChildMutations>
}) {
  const t = useT()
  const [bloodType, setBloodType] = useState('')
  const [allergies, setAllergies] = useState<AllergyEntry[]>([])
  const [chronic, setChronic] = useState('')
  const [doctorName, setDoctorName] = useState('')
  const [doctorPhone, setDoctorPhone] = useState('')
  const [emergency, setEmergency] = useState('')
  const [vaccinations, setVaccinations] = useState('')
  const [medName, setMedName] = useState('')
  const [medDose, setMedDose] = useState('')

  useEffect(() => {
    setBloodType(health?.blood_type ?? '')
    setAllergies(health?.allergies ?? [])
    setChronic(health?.chronic_conditions ?? '')
    setDoctorName(health?.doctor_name ?? '')
    setDoctorPhone(health?.doctor_phone ?? '')
    setEmergency(health?.emergency_notes ?? '')
    setVaccinations(health?.vaccinations_note ?? '')
  }, [health])

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('children.health.bloodType')}>
            <TextInput
              value={bloodType}
              onChange={(e) => setBloodType(e.target.value)}
              disabled={!canManage}
            />
          </Field>
          <Field label={t('children.health.doctorPhone')}>
            <TextInput
              dir="ltr"
              value={doctorPhone}
              onChange={(e) => setDoctorPhone(e.target.value)}
              disabled={!canManage}
            />
          </Field>
        </div>
        <Field label={t('children.health.doctorName')}>
          <TextInput
            value={doctorName}
            onChange={(e) => setDoctorName(e.target.value)}
            disabled={!canManage}
          />
        </Field>
        <Field label={t('children.health.allergies')}>
          <div className="flex flex-col gap-2">
            {allergies.map((a, i) => (
              <span key={i} className="flex gap-2">
                <TextInput
                  value={a.name}
                  onChange={(e) => {
                    const next = [...allergies]
                    next[i] = { ...next[i], name: e.target.value }
                    setAllergies(next)
                  }}
                  placeholder={t('children.health.allergyName')}
                  disabled={!canManage}
                />
                <TextInput
                  value={a.severity ?? ''}
                  onChange={(e) => {
                    const next = [...allergies]
                    next[i] = { ...next[i], severity: e.target.value }
                    setAllergies(next)
                  }}
                  placeholder={t('children.health.allergySeverity')}
                  disabled={!canManage}
                />
              </span>
            ))}
            {canManage && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAllergies([...allergies, { name: '' }])}
              >
                <Plus size={16} />
                {t('children.health.addAllergy')}
              </Button>
            )}
          </div>
        </Field>
        <Field label={t('children.health.chronic')}>
          <TextArea
            value={chronic}
            onChange={(e) => setChronic(e.target.value)}
            disabled={!canManage}
            rows={2}
          />
        </Field>
        <Field label={t('children.health.emergencyNotes')}>
          <TextArea
            value={emergency}
            onChange={(e) => setEmergency(e.target.value)}
            disabled={!canManage}
            rows={2}
          />
        </Field>
        <Field label={t('children.health.vaccinations')}>
          <TextArea
            value={vaccinations}
            onChange={(e) => setVaccinations(e.target.value)}
            disabled={!canManage}
            rows={2}
          />
        </Field>
        {canManage && (
          <Button
            onClick={() =>
              void mutations.saveHealth.mutateAsync({
                childId,
                profile: {
                  blood_type: bloodType || null,
                  allergies: allergies.filter((a) => a.name.trim()),
                  chronic_conditions: chronic || null,
                  doctor_name: doctorName || null,
                  doctor_phone: doctorPhone || null,
                  emergency_notes: emergency || null,
                  vaccinations_note: vaccinations || null,
                },
              })
            }
          >
            {t('common.save')}
          </Button>
        )}
      </Card>

      <Card className="flex flex-col gap-2">
        <div className="type-section">{t('children.health.medications')}</div>
        {(medications ?? []).map((m) => (
          <div key={m.id} className="flex items-center justify-between">
            <span className="type-body">
              {m.medicine} — {m.dose}
              <span className="type-badge text-muted block">{m.times.join(' • ')}</span>
            </span>
            {canManage && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void mutations.deleteMedication.mutateAsync(m.id)}
                aria-label={t('common.delete')}
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        ))}
        {canManage && (
          <div className="flex gap-2">
            <TextInput
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              placeholder={t('children.health.medicine')}
            />
            <TextInput
              value={medDose}
              onChange={(e) => setMedDose(e.target.value)}
              placeholder={t('children.health.dose')}
            />
            <Button
              size="sm"
              disabled={!medName.trim() || !medDose.trim()}
              onClick={async () => {
                await mutations.saveMedication.mutateAsync({
                  childId,
                  input: {
                    medicine: medName,
                    dose: medDose,
                    times: [],
                    guardian_note: null,
                  },
                })
                setMedName('')
                setMedDose('')
              }}
            >
              <Plus size={16} />
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
