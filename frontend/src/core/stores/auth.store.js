import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/core/lib/supabase'
import { useFinanceStore } from '@/modules/finance/stores/finance.store'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const message = ref(null)
  const isAuthModalOpen = ref(false)
  const initialized = ref(false)

  let authSubscription = null

  const isAuthenticated = computed(() => Boolean(user.value))

  const userAvatarUrl = computed(
    () => user.value?.user_metadata?.avatar_url || user.value?.user_metadata?.picture || null
  )

  const userDisplayName = computed(
    () => user.value?.user_metadata?.full_name || user.value?.email || ''
  )

  const userInitials = computed(() => {
    const name = user.value?.user_metadata?.full_name || user.value?.email
    if (!name) return 'NM'
    return name.slice(0, 2).toUpperCase()
  })

  function openAuthModal() {
    error.value = null
    message.value = null
    isAuthModalOpen.value = true
  }

  function closeAuthModal() {
    isAuthModalOpen.value = false
    error.value = null
    message.value = null
  }

  async function initAuth() {
    if (initialized.value) return
    initialized.value = true

    if (!isSupabaseConfigured || !supabase) return

    const { data } = await supabase.auth.getSession()
    session.value = data?.session || null
    user.value = data?.session?.user || null

    if (authSubscription) authSubscription.unsubscribe()
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      const prevUserId = user.value?.id || null
      const nextUserId = nextSession?.user?.id || null
      session.value = nextSession || null
      user.value = nextSession?.user || null

      if (prevUserId !== nextUserId) {
        const financeStore = useFinanceStore()
        await financeStore.loadMonth(financeStore.currentMonth)
      }
    })
    authSubscription = listener?.subscription || null
  }

  async function signIn(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      error.value = 'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY ในไฟล์ .env'
      return false
    }

    loading.value = true
    error.value = null
    message.value = null

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) throw signInError

      session.value = data.session
      user.value = data.user
      closeAuthModal()

      const financeStore = useFinanceStore()
      await financeStore.loadMonth(financeStore.currentMonth)
      return true
    } catch (err) {
      error.value = err.message || 'Sign in failed'
      return false
    } finally {
      loading.value = false
    }
  }

  async function signUp(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      error.value = 'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY ในไฟล์ .env'
      return false
    }

    loading.value = true
    error.value = null
    message.value = null

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      })
      if (signUpError) throw signUpError

      if (data.session) {
        session.value = data.session
        user.value = data.user
        closeAuthModal()

        const financeStore = useFinanceStore()
        await financeStore.loadMonth(financeStore.currentMonth)
      } else {
        message.value = 'Sign up successful! Please check your email to confirm your account.'
      }
      return true
    } catch (err) {
      error.value = err.message || 'Sign up failed'
      return false
    } finally {
      loading.value = false
    }
  }

  async function signInWithGoogle() {
    if (!isSupabaseConfigured || !supabase) {
      error.value = 'ยังไม่ได้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY ในไฟล์ .env'
      return false
    }

    loading.value = true
    error.value = null
    message.value = null

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      })
      if (oauthError) throw oauthError
      return true
    } catch (err) {
      error.value = err.message || 'Google sign in failed'
      loading.value = false
      return false
    }
  }

  async function signOut() {
    if (!supabase) return
    loading.value = true
    error.value = null

    try {
      await supabase.auth.signOut()
      session.value = null
      user.value = null
      closeAuthModal()

      const financeStore = useFinanceStore()
      await financeStore.loadMonth(financeStore.currentMonth)
    } catch (err) {
      error.value = err.message || 'Sign out failed'
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    session,
    loading,
    error,
    message,
    isAuthModalOpen,
    isAuthenticated,
    isSupabaseConfigured,
    userAvatarUrl,
    userDisplayName,
    userInitials,
    openAuthModal,
    closeAuthModal,
    initAuth,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
  }
})
