/**
 * مهلة بوابة الهوية (إصلاح 2026-12-14): أقصى مدة تبقى فيها القشرة في
 * حالة التحميل قبل أن تعرض للمستخدم نصاً واضحاً + زر «إعادة المحاولة»
 * بدل skeletons تلف للأبد.
 *
 * القيمة تأتي من إعداد البناء `VITE_GATE_TIMEOUT_MS` — لا رقم مدفون في
 * المكوّن. الثابت أدناه احتياطي فقط عند غياب الإعداد أو عند قيمة غير
 * صالحة (أصفار أو نص)، ومسجّل في `.env.example` و`docs/INFRASTRUCTURE.md`.
 */
const FALLBACK_GATE_TIMEOUT_MS = 12_000

/** يقرأ مهلة البوابة (مللي ثانية) من إعداد البناء، ويرجع الاحتياطي عند الغياب */
export function readGateTimeoutMs(): number {
  const raw = import.meta.env.VITE_GATE_TIMEOUT_MS as string | undefined
  const parsed = raw === undefined || raw === '' ? NaN : Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : FALLBACK_GATE_TIMEOUT_MS
}
