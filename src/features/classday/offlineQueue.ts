import type { AttendanceUpsert } from './api'

/**
 * طابور حضور أوفلاين (نمط المدرس المبسّط): عمليات upsert حضور/استلام
 * وحذف سجل (تراجع اليوم) تُحفظ في localStorage عند غياب الاتصال أو
 * فشل الكتابة، وتُفرَّغ بالترتيب عند عودة النت. المفتاح مقيد بالحضانة
 * حتى لا تتسرب عمليات حضانة لجلسة أخرى (درس SEC-L5 عند المدرس).
 *
 * قاعدة الدمج — آخر نية لنفس الطفل/اليوم تغلب: upsert بعد delete
 * يستبدل الحذف، وdelete بعد upsert يستبدل الكتابة، وdelete مكرر
 * بلا عمل. مدخلات v1 القديمة بلا حقل kind تُقرأ كـupsert (توافق رجعي).
 */
const QUEUE_KEY = 'nounou-attendance-queue-v1'

type QueueEntry = {
  nurseryId: string
  queuedAt: string
} & (
  | { kind: 'upsert'; payload: AttendanceUpsert }
  | { kind: 'delete'; classDayId: string; childId: string }
)

function entryDay(e: QueueEntry): string {
  return e.kind === 'upsert' ? e.payload.class_day_id : e.classDayId
}

function entryChild(e: QueueEntry): string {
  return e.kind === 'upsert' ? e.payload.child_id : e.childId
}

function readQueue(): QueueEntry[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return (parsed as Record<string, unknown>[]).flatMap((e) => {
      if (typeof e !== 'object' || e === null) return []
      // مدخل v1 بلا kind = upsert قديم
      if (!('kind' in e) && 'payload' in e) {
        return [
          {
            nurseryId: String(e.nurseryId ?? ''),
            queuedAt: String(e.queuedAt ?? new Date().toISOString()),
            kind: 'upsert',
            payload: e.payload,
          } as QueueEntry,
        ]
      }
      if (e.kind === 'upsert' && 'payload' in e) return [e as QueueEntry]
      if (e.kind === 'delete' && 'classDayId' in e && 'childId' in e) {
        return [e as QueueEntry]
      }
      return []
    })
  } catch {
    return []
  }
}

function writeQueue(entries: QueueEntry[]): void {
  try {
    if (entries.length === 0) localStorage.removeItem(QUEUE_KEY)
    else localStorage.setItem(QUEUE_KEY, JSON.stringify(entries))
  } catch {
    // تخزين ممتلئ/محظور: العمليات تبقى في الذاكرة لهذه الجلسة فقط
  }
}

export function enqueueAttendance(nurseryId: string, payload: AttendanceUpsert): void {
  const entries = readQueue()
  // آخر كتابة لنفس الطفل/اليوم تغلب (دمج سطحي للحقول)
  const idx = entries.findIndex(
    (e) =>
      entryDay(e) === payload.class_day_id && entryChild(e) === payload.child_id,
  )
  const now = new Date().toISOString()
  if (idx >= 0) {
    const prev = entries[idx]
    if (prev.kind === 'upsert') {
      // upsert بعد upsert: دمج سطحي للحقول (سلوك v1 الأصلي)
      entries[idx] = {
        nurseryId,
        kind: 'upsert',
        payload: { ...prev.payload, ...payload },
        queuedAt: now,
      }
    } else {
      // upsert بعد delete: يستبدل الحذف — آخر نية تغلب
      entries[idx] = { nurseryId, kind: 'upsert', payload, queuedAt: now }
    }
  } else {
    entries.push({ nurseryId, kind: 'upsert', payload, queuedAt: now })
  }
  writeQueue(entries)
}

export function enqueueDelete(
  nurseryId: string,
  classDayId: string,
  childId: string,
): void {
  const entries = readQueue()
  const idx = entries.findIndex(
    (e) => entryDay(e) === classDayId && entryChild(e) === childId,
  )
  if (idx >= 0) {
    // delete بعد delete = بلا عمل (نفس النية)؛ وdelete بعد upsert
    // يستبدل الكتابة المعلّقة بالحذف — آخر نية تغلب
    if (entries[idx].kind === 'delete') return
    entries[idx] = {
      nurseryId,
      kind: 'delete',
      classDayId,
      childId,
      queuedAt: new Date().toISOString(),
    }
  } else {
    entries.push({
      nurseryId,
      kind: 'delete',
      classDayId,
      childId,
      queuedAt: new Date().toISOString(),
    })
  }
  writeQueue(entries)
}

export function pendingCount(nurseryId: string): number {
  return readQueue().filter((e) => e.nurseryId === nurseryId).length
}

export interface QueueWriters {
  write: (payload: AttendanceUpsert) => Promise<void>
  remove: (classDayId: string, childId: string) => Promise<void>
}

export async function flushQueue(
  nurseryId: string,
  writers: QueueWriters,
): Promise<number> {
  const entries = readQueue()
  const mine = entries.filter((e) => e.nurseryId === nurseryId)
  const rest = entries.filter((e) => e.nurseryId !== nurseryId)
  let flushed = 0
  const failed: QueueEntry[] = []
  for (const entry of mine) {
    try {
      if (entry.kind === 'upsert') await writers.write(entry.payload)
      else await writers.remove(entry.classDayId, entry.childId)
      flushed++
    } catch {
      failed.push(entry)
    }
  }
  writeQueue([...rest, ...failed])
  return flushed
}
