import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCheck } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { Fab } from '../../components/ui/Fab'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { useToast } from '../../components/ui/toast'
import { useT } from '../../i18n'
import { currentPeriod, formatMoney, todayISO } from '../../lib/format'
import { useNurserySettings } from '../settings/hooks'
import { useInvoices, useInvoiceMutations, useOverdue } from './hooks'
import { runFeeReminders } from './reminders'
import { makeStopFlag, type StopFlag } from '../../lib/bulk'
import { useAuth } from '../../lib/AuthProvider'
import { useCurrentNursery } from '../../hooks/useCurrentNursery'
import { InvoiceGroups } from './detail/InvoiceGroups'
import { IssueSheet } from './detail/IssueSheet'
import { OverdueSection } from './detail/OverdueSection'
import { PeriodNavigator } from './detail/PeriodNavigator'
import { TotalsCard } from './detail/TotalsCard'

/**
 * الفواتير (للمالك فقط — المشرفات لا يصلن هنا أصلاً بحكم RLS فتظهر لهن
 * حالة فارغة): قائمة الشهر + إصدار جماعي + قسم المتأخرات برسائل جاهزة.
 */
export function InvoicesPage() {
  const t = useT()
  const navigate = useNavigate()
  const showToast = useToast()
  const [period, setPeriod] = useState(currentPeriod())
  const invoices = useInvoices(period)
  const overdue = useOverdue()
  const [reminding, setReminding] = useState(false)
  const remindStopRef = useRef<StopFlag>(makeStopFlag())
  const issueStopRef = useRef<StopFlag>(makeStopFlag())
  const { user } = useAuth()
  const nursery = useCurrentNursery()
  const nurseryId = nursery.status === 'ready' ? nursery.nurseryId : null
  const settings = useNurserySettings()
  const mutations = useInvoiceMutations()
  const [issueOpen, setIssueOpen] = useState(false)
  const [paidOpen, setPaidOpen] = useState(false)
  const [dueDate, setDueDate] = useState('')
  const [issueError, setIssueError] = useState<string | null>(null)
  const [issueResult, setIssueResult] = useState<string | null>(null)

  // عيب 4 (فرق 100 ج): «المتبقي» = مجموع الأرصدة الموجبة فقط — نفس
  // تعريف الرئيسية (child_balances > 0) — والزيادة المدفوعة سطر مستقل
  // بدل ما تُخصم خفيةً من المتبقي (مريم دفعت 900 مقابل فاتورة 800).
  const totals = useMemo(() => {
    const list = (invoices.data ?? []).filter((i) => i.status !== 'cancelled')
    return {
      total: list.reduce((s, i) => s + i.total, 0),
      paid: list.reduce((s, i) => s + i.paid, 0),
      balance: list.reduce((s, i) => s + Math.max(i.balance, 0), 0),
      overpaid: list.reduce((s, i) => s + Math.max(-i.balance, 0), 0),
    }
  }, [invoices.data])

  // مجموعات الهوية (الموجة 4): متأخرة (رصيد قائم واستحقاقه فات) ثم
  // مستحقة ثم مدفوعة (مطوية افتراضيًا — قرار التصميم §5) ثم ملغاة.
  // التجميع من نفس الحقول المعروضة (balance/due_date/status) — المبالغ
  // والشارات كما هي حرفيًا.
  const groups = useMemo(() => {
    const list = invoices.data ?? []
    const today = todayISO()
    const isOverdue = (i: (typeof list)[number]) =>
      i.balance > 0 && i.due_date !== null && i.due_date < today
    return [
      {
        key: 'overdue',
        label: t('invoices.groupOverdue'),
        items: list.filter((i) => i.status !== 'cancelled' && isOverdue(i)),
      },
      {
        key: 'due',
        label: t('invoices.groupDue'),
        items: list.filter((i) => i.status !== 'cancelled' && i.balance > 0 && !isOverdue(i)),
      },
      {
        key: 'paid',
        label: t('invoices.groupPaid'),
        items: list.filter((i) => i.status !== 'cancelled' && i.balance <= 0),
      },
      {
        key: 'cancelled',
        label: t('invoices.statusCancelled'),
        items: list.filter((i) => i.status === 'cancelled'),
      },
    ].filter((g) => g.items.length > 0)
  }, [invoices.data, t])

  function shiftPeriod(p: string, delta: number): string {
    const [y, m] = p.split('-').map((x) => parseInt(x, 10))
    const d = new Date(y, (m - 1) + delta, 1)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
  }

  async function handleIssue() {
    setIssueError(null)
    try {
      issueStopRef.current = makeStopFlag()
      const res = await mutations.issue.mutateAsync({
        period,
        dueDate: dueDate || null,
        shouldStop: issueStopRef.current.shouldStop,
      })
      setIssueResult(
        `${t('invoices.issueDone', { count: res.issued })}${res.skipped ? ` — ${t('invoices.issueSkipped', { count: res.skipped })}` : ''}${
          res.noPrice.length > 0
            ? ` — ${t('invoices.issueNoPrice', { count: res.noPrice.length, names: res.noPrice.join(', ') })}`
            : ''
        }${
          res.stopped
            ? ` — ${t('common.bulkStopped', { done: res.issued, total: res.planned })}`
            : ''
        }`,
      )
    } catch (err) {
      setIssueError(err instanceof Error ? err.message : t('common.errorGeneric'))
    }
  }

  function reminderText(item: NonNullable<typeof overdue.data>[number]): string {
    const template = settings.data?.reminder_template ?? ''
    return template
      .replaceAll('{guardian}', item.guardianName ?? '')
      .replaceAll('{name}', item.childName)
      .replaceAll('{period}', item.oldestPeriod)
      .replaceAll('{balance}', formatMoney(item.balance))
      .replaceAll('{paid}', '')
      .replaceAll('{total}', '')
  }

  async function handleRemindAll() {
    setReminding(true)
    try {
      remindStopRef.current = makeStopFlag()
      const run = await runFeeReminders(nurseryId!, user?.id ?? null, remindStopRef.current.shouldStop)
      showToast(
        t('invoices.remindersRun', {
          attempted: run.attempted,
          skipped: run.skippedRecent,
        }) +
          (run.stopped
            ? ' — ' +
              t('common.bulkStopped', {
                done: run.attempted + run.skippedRecent,
                total: run.total,
              })
            : ''),
      )
    } catch {
      showToast(t('common.errorGeneric'), 'error')
    } finally {
      setReminding(false)
    }
  }

  async function copyOverdue() {
    const lines = (overdue.data ?? []).map(
      (o) => `${o.childName} — ${formatMoney(o.balance)}`,
    )
    await navigator.clipboard.writeText(lines.join('\n'))
    showToast(t('invoices.overdueCopied'))
  }

  return (
    <div className="flex flex-col gap-4">
      <PeriodNavigator
        period={period}
        onShift={(delta) => setPeriod(shiftPeriod(period, delta))}
      />

      <TotalsCard totals={totals} />

      {invoices.isPending ? (
        <LoadingState />
      ) : invoices.isError ? (
        <ErrorState
          message={t('common.errorGeneric')}
          onRetry={() => void invoices.refetch()}
        />
      ) : (invoices.data ?? []).length === 0 ? (
        <EmptyState title={t('invoices.emptyTitle')} hint={t('invoices.emptyBody')} />
      ) : (
        <InvoiceGroups
          groups={groups}
          paidOpen={paidOpen}
          onTogglePaid={() => setPaidOpen((v) => !v)}
          onOpen={(inv) => navigate(`/invoices/${inv.id}`)}
        />
      )}

      {(overdue.data ?? []).length > 0 && (
        <OverdueSection
          items={overdue.data ?? []}
          reminding={reminding}
          onRemindAll={handleRemindAll}
          onStopReminding={() => remindStopRef.current.stop()}
          onCopyOverdue={copyOverdue}
          reminderText={reminderText}
        />
      )}

      <Fab
        label={t('invoices.issueNow')}
        ariaLabel={t('invoices.issueNow')}
        icon={CheckCheck}
        onClick={() => {
          setIssueResult(null)
          setIssueOpen(true)
        }}
      />
      <IssueSheet
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        period={period}
        dueDate={dueDate}
        onDueDateChange={setDueDate}
        issuePending={mutations.issue.isPending}
        onIssue={handleIssue}
        onStopIssue={() => issueStopRef.current.stop()}
        issueResult={issueResult}
        issueError={issueError}
      />
    </div>
  )
}
