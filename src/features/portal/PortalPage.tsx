import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Chip, ChipRow } from '../../components/ui/form'
import { ErrorState, LoadingState } from '../../components/ui/states'
import { Mascot } from '../../components/mascot/Mascot'
import { useT } from '../../i18n'
import { useLocale, setLocale } from '../../i18n/locale'
import {
  formatMoney,
  shiftISODate,
  todayISO,
  waLink,
} from '../../lib/format'
import * as api from './api'
import { BusLiveSection } from './BusLiveSection'
import { CircularsSection } from './CircularsSection'
import { DataRightsSection } from './DataRightsSection'
import { DaySection } from './DaySection'
import { NotificationsBell } from './NotificationsBell'
import { PaySection } from './PaySection'
import { PhotosSection } from './PhotosSection'
import { StatementSection } from './StatementSection'
import { PortalDayHero } from './PortalDayHero'
import { QaButton } from './QaButton'
import { MessagesButton } from './MessagesButton'
import { TrustSection } from './TrustSection'
import { capturePortalToken, getStoredPortalToken } from './session'

/**
 * بوابة ولي الأمر العامة (/p/:token): بلا حساب وبلا تثبيت — الرابط
 * الموقّع وحده هو الهوية، وكل البيانات عبر RPCs محروسة بالتوكن.
 * المحتوى: يوم الطفل (وصول/استلام + تقرير منشور + صور بموافقة) +
 * كشف حساب + دفع بتحويل مع إثبات + إعلانات + كود الاستلام عند تفعيله.
 */

export function PortalPage() {
  const t = useT()
  const locale = useLocale()
  const { token: urlToken } = useParams()
  // جلسة الجهاز (3A-375): أول فتح يلتقط التوكن ويخزنه وينظف شريط
  // العنوان؛ الزيارات اللاحقة بلا توكن تقرأ المخزن تلقائياً.
  const [sessionToken, setSessionToken] = useState<string | null>(() =>
    getStoredPortalToken(),
  )
  useEffect(() => {
    if (urlToken) setSessionToken(capturePortalToken(urlToken))
  }, [urlToken])
  const token = urlToken ?? sessionToken
  const [childId, setChildId] = useState<string | null>(null)
  const [date, setDate] = useState(todayISO())

  const overview = useQuery({
    queryKey: ['portal-overview', token],
    enabled: Boolean(token),
    queryFn: () => api.fetchPortalOverview(token!),
    retry: false,
  })

  const activeChild =
    overview.data?.children.find((c) => c.id === childId) ??
    overview.data?.children[0]

  const day = useQuery({
    queryKey: ['portal-day', token, activeChild?.id, date],
    enabled: Boolean(token && activeChild),
    queryFn: () => api.fetchPortalChildDay(token!, activeChild!.id, date),
    retry: false,
  })

  // بلا توكن في الرابط ولا جلسة مخزنة: ليست حالة تحميل — اطلب رابطاً
  // جديداً (قبل 375 كانت هذه الحالة عالق تحميل بلا نهاية).
  if (!token) {
    return (
      <div className="min-h-dvh bg-bg text-text flex items-center justify-center p-4">
        <Card className="text-center py-8 max-w-sm w-full">
          <div className="flex justify-center mb-3">
            <Mascot size={64} state="empty" />
          </div>
          <div className="type-section mb-1">{t('portal.invalidLink')}</div>
          <p className="type-secondary text-muted">{t('portal.invalidLinkBody')}</p>
        </Card>
      </div>
    )
  }

  if (overview.isPending) return <LoadingState />
  if (overview.isError || !overview.data) {
    return (
      <div className="min-h-dvh bg-bg text-text flex items-center justify-center p-4">
        <Card className="text-center py-8 max-w-sm w-full">
          <div className="flex justify-center mb-3">
            <Mascot size={64} state="empty" />
          </div>
          <div className="type-section mb-1">{t('portal.invalidLink')}</div>
          <p className="type-secondary text-muted">{t('portal.invalidLinkBody')}</p>
        </Card>
      </div>
    )
  }

  const { nursery, guardian, children } = overview.data
  const viewOnly = overview.data.access_scope === 'view'
  const nurseryWa = waLink(nursery.phone)

  return (
    <div className="min-h-dvh bg-bg text-text">
      {nursery.brand_color && (
        <div style={{ backgroundColor: nursery.brand_color }} className="h-1.5" />
      )}
      <div className="mx-auto max-w-[640px] px-4 pt-6 pb-10 flex flex-col gap-4">
        <header className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {nursery.logo_url ? (
              <img
                src={nursery.logo_url}
                alt=""
                className="w-12 h-12 rounded-2xl object-cover"
              />
            ) : (
              <Mascot size={48} />
            )}
            <div>
              <div className="type-section">{nursery.name}</div>
              {viewOnly && (
                <span className="type-badge bg-soft rounded-full px-2 py-0.5">
                  {t('portal.viewOnlyBadge')}
                </span>
              )}
            </div>
          </div>
          <span className="flex items-center gap-1">
            {!viewOnly && <MessagesButton token={token} />}
            <QaButton token={token} viewOnly={viewOnly} />
            <NotificationsBell
              token={token}
              childName={(id) =>
                children.find((c) => c.id === id)?.full_name ?? ''
              }
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
            >
              {locale === 'ar' ? t('common.langEn') : t('common.langAr')}
            </Button>
          </span>
        </header>

        {/* هوية نونو — الموجة 1: ترويسة دافئة بنونا (قصّة نصفية) + ترحيب
            باسم الوصي + شريحة اسم الحضانة — عنصر نونا الوحيد في الصفحة */}
        <div className="bg-surface rounded-2xl p-4 flex items-center gap-4 shadow-card">
          <div className="flex-1 min-w-0">
            <h1 className="type-title mb-1">
              {t('portal.nounaGreeting', {
                name: guardian.full_name.split(' ')[0],
              })}
            </h1>
            <p className="type-secondary text-muted">
              {t('portal.nounaIntro', {
                name:
                  activeChild?.full_name.split(' ')[0] ??
                  children[0]?.full_name.split(' ')[0] ??
                  '',
              })}
            </p>
            <span className="inline-block mt-2 type-badge bg-soft text-primary rounded-full px-2.5 py-1">
              {nursery.name}
            </span>
          </div>
          <img
            src="/nouna/nouna-half.png"
            alt=""
            className="w-[86px] shrink-0 rounded-[20px] shadow-card select-none"
          />
        </div>

        {children.length > 1 && (
          <ChipRow>
            {children.map((c) => (
              <Chip
                key={c.id}
                active={activeChild?.id === c.id}
                onClick={() => setChildId(c.id)}
              >
                {c.full_name}
              </Chip>
            ))}
          </ChipRow>
        )}

        {activeChild && (
          <>
            <Card className="flex items-center justify-between py-3">
              <span className="type-body">{activeChild.full_name}</span>
              {activeChild.balance > 0 ? (
                <span className="type-badge text-bad-text bg-bad-soft rounded-full px-2 py-1">
                  {t('portal.balanceDue')}: {formatMoney(activeChild.balance)}
                </span>
              ) : (
                <span className="type-badge text-good-text">
                  {t('portal.allSettled')}
                </span>
              )}
            </Card>

            <BusLiveSection token={token} />

            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDate(shiftISODate(date, -1))}
                aria-label={t('portal.pickDate')}
              >
                <ChevronRight size={18} className={locale === 'en' ? 'rotate-180' : undefined} />
              </Button>
              <span className="type-section">
                {t('portal.dayTitle', { name: activeChild.full_name.split(' ')[0] })}
                {' — '}
                {date}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={date >= todayISO()}
                onClick={() => setDate(shiftISODate(date, 1))}
                aria-label={t('portal.pickDate')}
              >
                <ChevronLeft size={18} className={locale === 'en' ? 'rotate-180' : undefined} />
              </Button>
            </div>

            {day.isPending ? (
              <LoadingState />
            ) : day.isError || !day.data ? (
              <ErrorState
                message={t('common.errorGeneric')}
                onRetry={() => void day.refetch()}
              />
            ) : (
              <>
                <PortalDayHero
                  day={day.data}
                  childName={activeChild.full_name.split(' ')[0]}
                />
                <DaySection day={day.data} />
                <PhotosSection token={token!} photos={day.data.photos} watermark={nursery.name} />
                <StatementSection day={day.data} />
                {!viewOnly && (
                <PaySection
                  token={token!}
                  childId={activeChild.id}
                  balance={activeChild.balance}
                  proofs={day.data.proofs}
                  onSent={() => void day.refetch()}
                />
                )}
                {day.data.pickup_code && (
                  <Card className="text-center py-4">
                    <div className="type-secondary text-muted">
                      {t('portal.pickupCodeTitle')}
                    </div>
                    <div className="type-title tracking-[0.3em]" dir="ltr">
                      {day.data.pickup_code}
                    </div>
                    <div className="type-badge text-muted">
                      {t('portal.pickupCodeHint')}
                    </div>
                  </Card>
                )}
              </>
            )}
          </>
        )}

        <CircularsSection token={token!} viewOnly={viewOnly} />

        <DataRightsSection token={token!} viewOnly={viewOnly} />
        <TrustSection token={token!} />

        {nurseryWa && (
          <a
            href={nurseryWa}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-full bg-good-soft text-good-text py-3 type-body font-semibold"
          >
            <MessageCircle size={18} />
            {t('portal.contactNursery')}
          </a>
        )}
      </div>
    </div>
  )
}
