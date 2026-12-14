import { useEffect, useState } from 'react'
import { readGateTimeoutMs } from '../lib/gateTimeout'

/**
 * يرصد بقاء البوابة في حالة التحميل مدة تتجاوز المهلة المضبوطة في
 * الإعداد (`VITE_GATE_TIMEOUT_MS`) — حينها يصبح للمستخدم نص + زر
 * «إعادة المحاولة» بدل هيكل تحميل أبدي.
 *
 * - يبدأ العدّ من جديد كلما تغيّر `attempt` (ضغط «إعادة المحاولة»).
 * - يعود false فوراً بمجرد خروج البوابة من التحميل، فيختفي التنبيه
 *   بلا انتظار انتهاء المؤقّت.
 */
export function useStalledLoading(
  loading: boolean,
  attempt = 0,
  timeoutMs: number = readGateTimeoutMs(),
): boolean {
  const [stalled, setStalled] = useState(false)

  useEffect(() => {
    if (!loading) {
      setStalled(false)
      return
    }
    setStalled(false)
    const id = window.setTimeout(() => setStalled(true), timeoutMs)
    return () => window.clearTimeout(id)
  }, [loading, attempt, timeoutMs])

  return stalled
}
