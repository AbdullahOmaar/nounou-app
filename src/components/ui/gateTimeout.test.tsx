import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readGateTimeoutMs } from '../../lib/gateTimeout'
import { useStalledLoading } from '../../hooks/useStalledLoading'
import { GateTimeoutState } from './states'
import { PullToRefresh } from './PullToRefresh'
import { t } from '../../i18n'

/**
 * بوابة الهوية (إصلاح 2026-12-14): عيبان حقيقيان —
 * ١) skeletons أبدية بلا مهلة ولا مخرج للمستخدم.
 * ٢) نص «جارٍ التحميل…» يبقى في الـDOM بعد اكتمال الصفحة (pill مخفي
 *    بـopacity-0 + aria-hidden) فيفشل أي فحص نصّي على صفحة شاغالة.
 * هذا الملف يحرس الاثنين: قراءة المهلة من الإعداد، رصد التعليق، بطاقة
 * التنبيه بزرّها، وخلوّ مؤشر السحب من نص التحميل وهو خامل.
 */

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

describe('مهلة البوابة — تُقرأ من الإعداد لا من رقم مدفون', () => {
  it('تأخذ قيمتها من VITE_GATE_TIMEOUT_MS', () => {
    vi.stubEnv('VITE_GATE_TIMEOUT_MS', '4500')
    expect(readGateTimeoutMs()).toBe(4500)
  })

  it('احتياطي 12000 عند غياب الإعداد أو قيمة غير صالحة', () => {
    vi.stubEnv('VITE_GATE_TIMEOUT_MS', '')
    expect(readGateTimeoutMs()).toBe(12000)
    vi.stubEnv('VITE_GATE_TIMEOUT_MS', 'abc')
    expect(readGateTimeoutMs()).toBe(12000)
    vi.stubEnv('VITE_GATE_TIMEOUT_MS', '0')
    expect(readGateTimeoutMs()).toBe(12000)
  })
})

describe('رصد تعليق البوابة', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('لا يعلن التعطل قبل انتهاء المهلة، ويعلنه بعدها', () => {
    const { result } = renderHook(() => useStalledLoading(true, 0, 5000))
    expect(result.current).toBe(false)
    act(() => {
      vi.advanceTimersByTime(4999)
    })
    expect(result.current).toBe(false)
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe(true)
  })

  it('يتراجع فوراً بمجرد خروج البوابة من التحميل', () => {
    const { result, rerender } = renderHook(
      ({ loading }: { loading: boolean }) => useStalledLoading(loading, 0, 5000),
      { initialProps: { loading: true } },
    )
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(result.current).toBe(true)
    rerender({ loading: false })
    expect(result.current).toBe(false)
  })

  it('محاولة جديدة تعيد العدّ من الصفر', () => {
    const { result, rerender } = renderHook(
      ({ attempt }: { attempt: number }) => useStalledLoading(true, attempt, 5000),
      { initialProps: { attempt: 0 } },
    )
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(result.current).toBe(true)
    rerender({ attempt: 1 })
    expect(result.current).toBe(false)
    act(() => {
      vi.advanceTimersByTime(4999)
    })
    expect(result.current).toBe(false)
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe(true)
  })
})

describe('بطاقة مهلة البوابة', () => {
  it('نص واضح + زر إعادة المحاولة، وبلا هيكل تحميل', () => {
    const onRetry = vi.fn()
    const { container } = render(<GateTimeoutState onRetry={onRetry} />)
    expect(container.querySelector('[data-gate-timeout]')).not.toBeNull()
    expect(screen.getByText(t('common.gateTimeoutTitle'))).toBeTruthy()
    expect(screen.getByText(t('common.gateTimeoutBody'))).toBeTruthy()
    expect(container.querySelector('[data-loading-overlay]')).toBeNull()
    expect(container.querySelectorAll('.animate-pulse').length).toBe(0)
    expect(container.textContent).not.toContain(t('common.loading'))
  })

  it('الزر يستدعي onRetry', () => {
    const onRetry = vi.fn()
    render(<GateTimeoutState onRetry={onRetry} />)
    fireEvent.click(screen.getByText(t('common.retry')))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('مؤشر السحب للتحديث', () => {
  it('لا يترك نص «جارٍ التحميل…» في الـDOM وهو خامل', () => {
    const { container } = render(
      <PullToRefresh onRefresh={async () => undefined}>
        <div>محتوى الصفحة</div>
      </PullToRefresh>,
    )
    expect(container.textContent).not.toContain(t('common.loading'))
    expect(container.textContent).toContain('محتوى الصفحة')
  })
})
