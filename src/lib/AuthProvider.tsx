import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './supabase'

interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  /** false تعني الوضع التجريبي بلا اتصال بـ Supabase */
  configured: boolean
  /** إعادة فحص الجلسة بعد تعليق البوابة (زر «حاول تاني») */
  retrySession: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: true,
  configured: false,
  retrySession: async () => undefined,
  signOut: async () => undefined,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  /**
   * إعادة فحص الجلسة يدوياً (بوابة عالقة): تعيد التحميل من جديد ثم
   * تحسم بالجلسة المقروءة — مصير فشل القراءة هو نفسه مصير القراءة الأولى:
   * تبقى الحالة السابقة، فإن تكرر التعليق عاد تنبيه المهلة بعد مهلته.
   */
  const retrySession = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const { data } = await supabase.auth.getSession()
      setSession(data.session)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      // وضع تجريبي: لا توجد جلسة ولا اتصال
      setLoading(false)
      return
    }

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      configured: isSupabaseConfigured,
      retrySession,
      signOut: async () => {
        // مسح بقايا الجهاز حتى لا يرثها الحساب التالي (SEC-L5): اختيار
        // مساحة العمل دائماً، ومفتاح طابور الحضور فقط إن كان فارغاً —
        // عناصر معلّقة غير مُزامَنة بيانات مستخدم لا تُحذف أبداً عند
        // الخروج (وهي مقيدة بـ teacher_id ولا تُزامَن إلا في جلسته)
        try {
          localStorage.removeItem('teacher-app-active-teacher')
          const rawQueue = localStorage.getItem('teacher-app-attendance-queue-v1')
          if (rawQueue) {
            const parsed: unknown = JSON.parse(rawQueue)
            if (Array.isArray(parsed) && parsed.length === 0) {
              localStorage.removeItem('teacher-app-attendance-queue-v1')
            }
          }
        } catch {
          // تجاهل: تخزين غير متاح
        }
        await supabase?.auth.signOut()
      },
    }),
    [session, loading, retrySession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
