import { useEffect } from 'react'
import { initPushNotifications } from '../lib/push'
import { useLocale, localeDir } from '../i18n/locale'

export function LocaleEffect() {
  const locale = useLocale()
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = localeDir(locale)
  }, [locale])
  return null
}

export function NativeEffect() {
  useEffect(() => {
    // التطبيق الأصلي فقط (3A-412): تسجيل إشعارات الدفع — على الويب لا شيء
    void initPushNotifications()
  }, [])
  return null
}
