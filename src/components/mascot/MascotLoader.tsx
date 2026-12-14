import { Mascot } from './Mascot'
import { VersionLine } from '../ui/VersionLine'
import { useT } from '../../i18n'
import { usePrefersReducedMotion } from './useMascotVisible'

/**
 * محمّل داخل منطقة المحتوى: علامة نونو نابضة بهدوء (تُجمّد مع تقليل الحركة).
 * `caption` لإظهار سطر «جارٍ التحميل…» جوه المحمّل. يُمرّر false حين
 * يكون للمستدعي سطره الخاص (Overlay الصفحة) حتى لا يتكرر النص مرتين
 * تحت بعضه (إصلاح 2026-12-14).
 */
export function MascotLoader({ size = 64, caption = true }: { size?: number; caption?: boolean }) {
  const t = useT()
  const reduced = usePrefersReducedMotion()
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div className={reduced ? undefined : 'animate-pulse'}>
        <Mascot state="loading" size={size} />
      </div>
      {caption && <p className="type-secondary">{t('common.loading')}</p>}
    </div>
  )
}

/** شاشة إقلاع كاملة أثناء فحص الجلسة */
export function MascotSplash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[var(--hatch-widget-bg)]">
      <MascotLoader size={96} />
      <VersionLine />
    </div>
  )
}
