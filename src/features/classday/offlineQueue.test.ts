import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  enqueueAttendance,
  enqueueDelete,
  flushQueue,
  pendingCount,
} from './offlineQueue'
import type { AttendanceUpsert } from './api'

function upsert(
  childId: string,
  status: AttendanceUpsert['status'] = 'present',
): AttendanceUpsert {
  return {
    nursery_id: 'n1',
    class_day_id: 'd1',
    child_id: childId,
    status,
    arrived_at: '08:00',
  }
}

describe('طابور الحضور الأوفلاين — حذف التراجع (دفعة 3)', () => {
  beforeEach(() => localStorage.clear())

  it('delete بعد upsert يستبدل الكتابة — التفريغ يحذف ولا يكتب', async () => {
    enqueueAttendance('n1', upsert('c1'))
    enqueueDelete('n1', 'd1', 'c1')
    expect(pendingCount('n1')).toBe(1)
    const written: AttendanceUpsert[] = []
    const write = async (p: AttendanceUpsert) => {
      written.push(p)
    }
    const remove = vi.fn(async () => {})
    const flushed = await flushQueue('n1', { write, remove })
    expect(flushed).toBe(1)
    expect(written).toHaveLength(0)
    expect(remove).toHaveBeenCalledWith('d1', 'c1')
    expect(pendingCount('n1')).toBe(0)
  })

  it('upsert بعد delete يستبدل الحذف — التفريغ يكتب ولا يحذف', async () => {
    enqueueDelete('n1', 'd1', 'c1')
    enqueueAttendance('n1', upsert('c1', 'absent'))
    expect(pendingCount('n1')).toBe(1)
    const written: AttendanceUpsert[] = []
    const write = async (p: AttendanceUpsert) => {
      written.push(p)
    }
    const remove = vi.fn(async () => {})
    await flushQueue('n1', { write, remove })
    expect(written).toHaveLength(1)
    expect(written[0]?.status).toBe('absent')
    expect(remove).not.toHaveBeenCalled()
  })

  it('delete مكرر بلا عمل (مدخل واحد)', () => {
    enqueueDelete('n1', 'd1', 'c1')
    enqueueDelete('n1', 'd1', 'c1')
    expect(pendingCount('n1')).toBe(1)
  })

  it('upsert بعد upsert يدمج الحقول (سلوك v1)', async () => {
    enqueueAttendance('n1', upsert('c1'))
    enqueueAttendance('n1', { ...upsert('c1'), status: 'leave', arrived_at: null })
    const written: AttendanceUpsert[] = []
    const write = async (p: AttendanceUpsert) => {
      written.push(p)
    }
    await flushQueue('n1', { write, remove: vi.fn(async () => {}) })
    expect(written).toHaveLength(1)
    expect(written[0]?.status).toBe('leave')
  })

  it('مدخل v1 القديم بلا kind يُقرأ كـupsert', async () => {
    localStorage.setItem(
      'nounou-attendance-queue-v1',
      JSON.stringify([
        {
          nurseryId: 'n1',
          payload: upsert('c1'),
          queuedAt: new Date().toISOString(),
        },
      ]),
    )
    // delete بعده يستبدله — لو لم يُقرأ كـupsert لصار العدد 2
    enqueueDelete('n1', 'd1', 'c1')
    expect(pendingCount('n1')).toBe(1)
  })

  it('التفريغ الفاشل يبقي المدخل في الطابور', async () => {
    enqueueDelete('n1', 'd1', 'c1')
    enqueueAttendance('n1', upsert('c2'))
    const flushed = await flushQueue('n1', {
      write: async () => {},
      remove: async () => {
        throw new Error('network')
      },
    })
    expect(flushed).toBe(1)
    expect(pendingCount('n1')).toBe(1)
  })

  it('العدّاد مقيد بالحضانة والتفريغ لا يمس حضانة أخرى', async () => {
    enqueueDelete('n1', 'd1', 'c1')
    enqueueDelete('n2', 'd1', 'c2')
    const remove = vi.fn(async () => {})
    await flushQueue('n1', { write: vi.fn(async () => {}), remove })
    expect(remove).toHaveBeenCalledTimes(1)
    expect(pendingCount('n1')).toBe(0)
    expect(pendingCount('n2')).toBe(1)
  })
})
