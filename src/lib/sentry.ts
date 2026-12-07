import * as Sentry from '@sentry/react'

/**
 * تتبّع أخطاء العميل (3A-350 — دفعة تقوية ما بعد التفعيل).
 *
 * الـDSN هنا قيمة افتراضية لأنها مش سر: بيتبعت للمتصفح أصلاً وبيظهر في
 * أي بيلد منشور. متغير البيئة `VITE_SENTRY_DSN` لو اتحط بيتقدّم عليها
 * (للتبديل بين بيئات من غير تعديل كود)، ولو اتحط سلسلة فاضية يتقفل
 * التتبع تماماً.
 *
 * الخصوصية أولاً: SDK v11 لا يرسل أي PII افتراضياً أصلاً، ولا تتبّع
 * أداء (tracesSampleRate: 0 — الحصة المجانية للأخطاء فقط)، ولا إعادة
 * تشغيل جلسات. الإصدار يُربط برقم نسخة التطبيق الواحد __APP_VERSION__.
 */
const DEFAULT_DSN =
  'https://7b29c24c9f4c6997d2842c5fef6073ce@o4512558010990592.ingest.de.sentry.io/4512558016495696'

let initialized = false

export function initSentry(): void {
  if (initialized) return
  const envDsn = import.meta.env.VITE_SENTRY_DSN as string | undefined
  const dsn = envDsn === undefined ? DEFAULT_DSN : envDsn
  if (!dsn) return
  Sentry.init({
    dsn,
    release: `nounou@${__APP_VERSION__}`,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0,
  })
  initialized = true
}

/** إبلاغ خطأ مُلتقَط يدوياً (حدّ الخطأ الجذري) — صامت بلا تهيئة. */
export function reportError(error: unknown): void {
  if (!initialized) return
  Sentry.captureException(error)
}
