import { Suspense, lazy, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { QrCode } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { useT } from '../../i18n'
import { todayISO } from '../../lib/format'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { useClasses } from '../classes/hooks'
import { enqueuePickupCode } from '../settings/whatsapp'
import { useNurserySettings } from '../settings/hooks'
import * as api from './api'
import { useAttendanceWriter, useClassDay, useDayChildren } from './hooks'
import { ChildCard } from './detail/ChildCard'
import { DayHeader } from './detail/DayHeader'
import { PickupLog } from './detail/PickupLog'
import { PickupSheet } from './detail/PickupSheet'
import { ProgressCard } from './detail/ProgressCard'
// ماسح QR يُحمَّل كسولاً عند أول فتح فقط (3A-335): مكتبة @zxing/browser
// كانت تضخّم حزمة شاشة اليوم (486KB) رغم أن المسح فعل اختياري نادر،
// فصارت حزمة منفصلة لا تصل الجهاز إلا عند ضغط زر المسح.
const QrScannerSheet = lazy(() =>
  import('./QrScannerSheet').then((m) => ({ default: m.QrScannerSheet })),
)

/**
 * «وضع الفصل»: شاشة اليوم التشغيلية — بلاطات كبيرة لكل طفل، وصول بلمسة
 * (أو مسح كارت)، غياب/إجازة، وتسليم من قايمة المصرح لهم فقط (+ كود
 * يومي عند تفعيله). الكتابة تمر بطابور الأوفلاين.
 */
export function ClassDayPage() {
  const t = useT()
  const { classId } = useParams()
  const navigate = useNavigate()
  const nursery = useCurrentNursery()
  const classes = useClasses()
  const className =
    classes.data?.find((c) => c.id === classId)?.name ?? ''
  const canAttend =
    nursery.status === 'ready' && nursery.can('can_take_attendance')
  const settings = useNurserySettings()
  const date = todayISO()
  const day = useClassDay(classId, date)
  const children = useDayChildren(classId, day.data?.id)
  const { write, remove, queued, actorId, nurseryId } = useAttendanceWriter()
  const showToast = useToast()
  const [search, setSearch] = useState('')
  const [pickupChild, setPickupChild] = useState<api.DayChild | null>(null)
  const [pickupCode, setPickupCode] = useState('')
  const [sendingCode, setSendingCode] = useState(false)
  const [codeError, setCodeError] = useState(false)
  const [scannerOpen, setScannerOpen] = useState(false)

  const list = useMemo(() => {
    const q = search.trim()
    return (children.data ?? []).filter(
      (d) => !q || d.child.full_name.includes(q),
    )
  }, [children.data, search])

  const doneCount = (children.data ?? []).filter((d) => d.attendance).length
  const total = (children.data ?? []).length
  const codeEnabled = settings.data?.pickup_code_enabled ?? false

  async function ensureCodes() {
    if (!nurseryId || !codeEnabled) return
    const ids = (children.data ?? []).map((d) => d.child.id)
    // توليد أكواد اليوم فقط — التحقق صار خادمياً (420-U2)، لا أكواد تُقارن هنا
    await api.ensurePickupCodes(nurseryId, ids, date)
  }

  function basePayload(d: api.DayChild): api.AttendanceUpsert {
    return {
      nursery_id: nurseryId!,
      class_day_id: day.data!.id,
      child_id: d.child.id,
      status: d.attendance?.status ?? 'present',
      arrived_at: d.attendance?.arrived_at ?? null,
      arrived_by: d.attendance?.arrived_by ?? null,
      arrival_method: d.attendance?.arrival_method ?? null,
      picked_up_at: d.attendance?.picked_up_at ?? null,
      picked_up_by: d.attendance?.picked_up_by ?? null,
      picked_up_guardian: d.attendance?.picked_up_guardian ?? false,
      picked_up_guardian_id: d.attendance?.picked_up_guardian_id ?? null,
      handed_by: d.attendance?.handed_by ?? null,
      pickup_code_used: d.attendance?.pickup_code_used ?? false,
    }
  }

  function markArrived(d: api.DayChild, method: 'manual' | 'qr' = 'manual') {
    write.mutate({
      ...basePayload(d),
      status: 'present',
      arrived_at: new Date().toISOString(),
      arrived_by: actorId,
      arrival_method: method,
    })
  }

  function markStatus(d: api.DayChild, status: 'absent' | 'leave') {
    write.mutate({
      ...basePayload(d),
      status,
      arrived_at: null,
      picked_up_at: null,
      picked_up_by: null,
    })
  }

  function undoDay(d: api.DayChild) {
    // التراجع = حذف سجل اليوم فيعود زر «وصل» (لا upsert بحالة present
    // وتاريخ null — تلك كانت تبقي البطاقة على زر «تسليم» لطفل لم يصل).
    // أوفلاين: الحذف يُطابَق ويُفرَّغ عند عودة النت (طابور الحذف) —
    // فيظهر توست انتظار (واللافتة `queued` تعرض العدد الدقيق) بدل خطأ عام.
    if (!day.data) return
    remove.mutate(
      { classDayId: day.data.id, childId: d.child.id },
      {
        onError: (err) => {
          if (err instanceof Error && err.message === 'offline') {
            showToast(t('attendance.syncPending', { count: queued + 1 }))
          } else {
            showToast(t('common.errorGeneric'), 'error')
          }
        },
      },
    )
  }

  async function handleScan(code: string) {
    setScannerOpen(false)
    if (!nurseryId) return
    const child = await api.findChildByCode(nurseryId, code.trim())
    if (!child) {
      showToast(t('attendance.qrUnknown'), 'error')
      return
    }
    const target = (children.data ?? []).find((d) => d.child.id === child.id)
    if (target) {
      markArrived(target, 'qr')
      showToast(t('attendance.qrChildArrived', { name: child.full_name }))
    } else {
      showToast(t('attendance.qrUnknown'), 'error')
    }
  }

  async function confirmPickup(
    personId: string | null,
    isGuardian: boolean,
    guardianId: string | null = null,
  ) {
    if (!pickupChild) return
    if (codeEnabled) {
      // 420-U2: تحقق خادمي ذرّي — الكود يُعلَّم مستخدماً وتُسجَّل المحاولات
      const verdict = await api.verifyPickupCode(
        nurseryId!,
        pickupChild.child.id,
        date,
        pickupCode,
      )
      if (!verdict.ok) {
        if (verdict.reason === 'error') {
          showToast(t('common.errorGeneric'), 'error')
        } else {
          setCodeError(true)
        }
        return
      }
    }
    write.mutate({
      ...basePayload(pickupChild),
      picked_up_at: new Date().toISOString(),
      picked_up_by: personId,
      picked_up_guardian: isGuardian,
      picked_up_guardian_id: guardianId,
      handed_by: actorId,
      pickup_code_used: codeEnabled,
    })
    setPickupChild(null)
    setPickupCode('')
    setCodeError(false)
  }

  async function sendPickupCode() {
    if (!pickupChild) return
    setSendingCode(true)
    try {
      const map = await api.ensurePickupCodes(
        nurseryId!,
        [pickupChild.child.id],
        date,
      )
      const code = map.get(pickupChild.child.id)
      if (!code) throw new Error('no_code')
      const status = await enqueuePickupCode(
        nurseryId!,
        pickupChild.child.id,
        code,
      )
      showToast(
        status === 'queued'
          ? t('attendance.codeQueued')
          : t('attendance.codeBlocked'),
      )
    } catch {
      showToast(t('common.errorGeneric'), 'error')
    } finally {
      setSendingCode(false)
    }
  }

  if (day.isPending || children.isPending) return <LoadingState />
  if (day.isError || children.isError || !day.data)
    return (
      <ErrorState
        message={t('common.errorGeneric')}
        onRetry={() => void children.refetch()}
      />
    )

  return (
    <div className="flex flex-col gap-3">
      <DayHeader
        className={className}
        date={date}
        search={search}
        onSearchChange={setSearch}
      />

      <ProgressCard queued={queued} doneCount={doneCount} total={total} />

      {/* زر QR الكهرماني — الإجراء البارز في الشاشة */}
      <Button
        variant="accent"
        full
        onClick={() => setScannerOpen(true)}
        aria-label={t('attendance.scanQr')}
      >
        <QrCode size={20} />
        {t('attendance.scanQrCta')}
      </Button>

      {list.length === 0 ? (
        <EmptyState title={t('children.emptyTitle')} hint={t('children.emptyBody')} />
      ) : (
        <div className="flex flex-col gap-2">
          {list.map((d) => (
            <ChildCard
              key={d.child.id}
              d={d}
              canAttend={canAttend}
              onArrived={(child) => markArrived(child)}
              onMarkStatus={(child, status) => markStatus(child, status)}
              onPickup={(child) => {
                void ensureCodes()
                setPickupChild(child)
              }}
              onUndo={(child) => undoDay(child)}
            />
          ))}
        </div>
      )}

      <PickupLog list={list} />

      {/* إقفال اليوم: زر واحد أسفل — إرسال تقارير اليوم (الخطوة التي
          تُقفِل اليوم فعلياً في المنتج؛ لا زر إغلاق وهمي بلا تنفيذ) */}
      {total > 0 && doneCount === total && (
        <Button full onClick={() => navigate('/reports')}>
          {t('attendance.sendReportsCta')}
        </Button>
      )}

      <PickupSheet
        pickupChild={pickupChild}
        codeEnabled={codeEnabled}
        showSendCode={
          codeEnabled && nursery.status === 'ready' && nursery.isOwner
        }
        pickupCode={pickupCode}
        codeError={codeError}
        sendingCode={sendingCode}
        onClose={() => setPickupChild(null)}
        onCodeChange={(value) => {
          setPickupCode(value)
          setCodeError(false)
        }}
        onSendCode={() => void sendPickupCode()}
        onConfirmPickup={(personId, isGuardian, guardianId) =>
          void confirmPickup(personId, isGuardian, guardianId)
        }
      />

      {scannerOpen && (
        <Suspense fallback={null}>
          <QrScannerSheet
            open
            onClose={() => setScannerOpen(false)}
            onCode={(code) => void handleScan(code)}
          />
        </Suspense>
      )}
    </div>
  )
}
