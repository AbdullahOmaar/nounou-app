import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import * as api from './api'

export function PhotosSection({
  token,
  photos,
  watermark,
}: {
  token: string
  photos: api.PortalDayPhoto[]
  watermark: string
}) {
  const t = useT()
  const [urls, setUrls] = useState<Map<string, string>>(new Map())
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const retriedRef = useRef<Set<string>>(new Set())

  // 420-T1: جلب متوازٍ (لا متسلسل) — روابط الصور الموقّعة تعيش 15 دقيقة فقط
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const entries = await Promise.all(
        photos.map(async (p) => [p.id, await api.fetchPortalPhotoUrl(token, p.id)] as const),
      )
      if (cancelled) return
      const next = new Map<string, string>()
      for (const [id, url] of entries) if (url) next.set(id, url)
      setUrls(next)
    })()
    return () => {
      cancelled = true
    }
  }, [token, photos])

  // رابط انتهى (ولي الأمر رجع للصفحة بعد ربع ساعة): إعادة طلب رابط جديد
  // لنفس الصورة مرة واحدة تلقائياً، ثم زر إعادة محاولة صريح عند الفشل.
  async function refreshPhoto(id: string) {
    const url = await api.fetchPortalPhotoUrl(token, id)
    if (url) {
      setFailed((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      setUrls((prev) => new Map(prev).set(id, url))
    } else {
      setFailed((prev) => new Set(prev).add(id))
    }
  }

  if (photos.length === 0) return null
  return (
    <section>
      <h2 className="type-section mb-2">{t('portal.photosTitle')}</h2>
      <div className="grid grid-cols-2 gap-2">
        {photos.map((p) => {
          const url = urls.get(p.id)
          if (url && !failed.has(p.id)) {
            return (
              <div key={p.id} className="relative overflow-hidden rounded-2xl">
                <img
                  src={url}
                  alt={p.caption ?? ''}
                  className="w-full aspect-square object-cover"
                  loading="lazy"
                  onError={() => {
                    if (!retriedRef.current.has(p.id)) {
                      retriedRef.current.add(p.id)
                      void refreshPhoto(p.id)
                    } else {
                      setFailed((prev) => new Set(prev).add(p.id))
                    }
                  }}
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <span
                    className="type-badge text-white opacity-40 select-none"
                    style={{
                      transform: 'rotate(-24deg)',
                      textShadow: '0 1px 3px rgba(0,0,0,0.6)',
                    }}
                  >
                    {watermark}
                  </span>
                </div>
              </div>
            )
          }
          if (failed.has(p.id)) {
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  retriedRef.current.delete(p.id)
                  void refreshPhoto(p.id)
                }}
                className="w-full aspect-square rounded-2xl bg-soft text-muted type-secondary"
              >
                {t('portal.photoRetry')}
              </button>
            )
          }
          return <div key={p.id} className="w-full aspect-square rounded-2xl bg-soft" />
        })}
      </div>
    </section>
  )
}
