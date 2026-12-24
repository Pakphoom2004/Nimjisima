<script setup>
import { ref } from 'vue'
import { X, Database, LogOut, CheckCircle2, AlertCircle } from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import BaseInput from '@/shared/components/BaseInput.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import { useAuthStore } from '@/core/stores/auth.store'
import { isSupabaseConfigured } from '@/core/lib/supabase'

const authStore = useAuthStore()

const mode = ref('signin') // 'signin' | 'signup'
const email = ref('')
const password = ref('')

async function handleSubmit() {
  if (!email.value.trim() || !password.value) return
  if (mode.value === 'signin') {
    await authStore.signIn(email.value, password.value)
  } else {
    await authStore.signUp(email.value, password.value)
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="authStore.isAuthModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      @click.self="authStore.closeAuthModal"
    >
      <BaseCard padding="lg" class="relative w-full max-w-md shadow-elevated">
        <button
          type="button"
          class="absolute right-5 top-5 rounded-full p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          aria-label="Close"
          @click="authStore.closeAuthModal"
        >
          <X class="h-4 w-4" />
        </button>

        <!-- Header -->
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface-muted text-ink">
            <Database class="h-5 w-5" />
          </div>
          <div>
            <h2 class="text-base font-semibold tracking-tight text-ink">
              {{ authStore.isAuthenticated ? 'Account & Supabase' : mode === 'signin' ? 'Sign In' : 'Sign Up' }}
            </h2>
            <p class="text-xs text-ink-muted">
              ซิงก์ข้อมูลการเงินของคุณแบบปลอดภัยด้วย Supabase
            </p>
          </div>
        </div>

        <!-- Case 1: .env not configured yet -->
        <div v-if="!isSupabaseConfigured" class="mt-5 space-y-4">
          <div class="rounded-2xl border border-border-subtle bg-surface-muted p-4 text-xs leading-relaxed text-ink-secondary">
            <p class="font-semibold text-ink">ยังไม่ได้ใส่ค่า Supabase ในไฟล์ .env</p>
            <ol class="mt-2 list-decimal space-y-1.5 pl-4">
              <li>รันไฟล์ <code class="font-mono text-ink">supabase/schema.sql</code> ใน Supabase SQL Editor</li>
              <li>ใส่ <code class="font-mono text-ink">VITE_SUPABASE_URL</code> และ <code class="font-mono text-ink">VITE_SUPABASE_PUBLISHABLE_KEY</code> ในไฟล์ <code class="font-mono text-ink">.env</code> ที่ root ของโปรเจกต์</li>
              <li>รีสตาร์ท <code class="font-mono text-ink">npm run dev</code> แล้วกลับมา Sign In ที่นี่</li>
            </ol>
          </div>

          <BaseButton variant="primary" class="w-full" @click="authStore.closeAuthModal">
            OK
          </BaseButton>
        </div>

        <!-- Case 2: Signed In -->
        <div v-else-if="authStore.isAuthenticated" class="mt-5 space-y-4">
          <div class="flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface-muted p-4">
            <img
              v-if="authStore.userAvatarUrl"
              :src="authStore.userAvatarUrl"
              alt="Profile"
              class="h-10 w-10 rounded-full object-cover ring-2 ring-surface"
            />
            <CheckCircle2 v-else class="h-5 w-5 shrink-0 text-emerald-500" />
            <div class="min-w-0">
              <p class="text-xs font-medium text-emerald-600 dark:text-emerald-400">Connected to Supabase</p>
              <p class="truncate text-sm font-semibold text-ink">{{ authStore.userDisplayName }}</p>
              <p v-if="authStore.userDisplayName !== authStore.user?.email" class="truncate text-xs text-ink-muted">
                {{ authStore.user?.email }}
              </p>
            </div>
          </div>

          <BaseButton
            variant="secondary"
            class="w-full"
            :disabled="authStore.loading"
            @click="authStore.signOut"
          >
            <LogOut class="h-4 w-4" />
            <span>Sign Out</span>
          </BaseButton>
        </div>

        <!-- Case 3: Sign In / Sign Up Form + Google OAuth -->
        <div v-else class="mt-5 space-y-4">
          <!-- Mode Switch -->
          <div class="grid grid-cols-2 gap-1 rounded-full bg-surface-muted p-1">
            <button
              type="button"
              class="rounded-full py-1.5 text-xs font-medium transition-colors"
              :class="
                mode === 'signin'
                  ? 'bg-[#0F0F0F] text-white dark:bg-white dark:text-[#0F0F0F]'
                  : 'text-ink-secondary hover:text-ink'
              "
              @click="mode = 'signin'"
            >
              Sign In
            </button>
            <button
              type="button"
              class="rounded-full py-1.5 text-xs font-medium transition-colors"
              :class="
                mode === 'signup'
                  ? 'bg-[#0F0F0F] text-white dark:bg-white dark:text-[#0F0F0F]'
                  : 'text-ink-secondary hover:text-ink'
              "
              @click="mode = 'signup'"
            >
              Sign Up
            </button>
          </div>

          <!-- Continue with Google -->
          <button
            type="button"
            :disabled="authStore.loading"
            class="flex w-full items-center justify-center gap-2.5 rounded-full border border-border-subtle bg-surface px-4 py-2.5 text-sm font-medium text-ink shadow-soft transition-all hover:bg-surface-muted active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            @click="authStore.signInWithGoogle"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>{{ mode === 'signin' ? 'Sign In with Google' : 'Sign Up with Google' }}</span>
          </button>

          <!-- Divider -->
          <div class="flex items-center gap-3">
            <div class="h-px flex-1 bg-border-subtle" />
            <span class="text-[11px] uppercase tracking-wider text-ink-muted">or</span>
            <div class="h-px flex-1 bg-border-subtle" />
          </div>

          <!-- Email / Password Form -->
          <form class="space-y-4" @submit.prevent="handleSubmit">
            <div class="space-y-3">
              <BaseInput
                v-model="email"
                label="Email"
                type="email"
                placeholder="you@example.com"
              />
              <BaseInput
                v-model="password"
                label="Password"
                type="password"
                placeholder="At least 6 characters"
                @enter="handleSubmit"
              />
            </div>

            <div
              v-if="authStore.error"
              class="flex items-start gap-2 rounded-2xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400"
            >
              <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
              <span>{{ authStore.error }}</span>
            </div>

            <div
              v-if="authStore.message"
              class="flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0" />
              <span>{{ authStore.message }}</span>
            </div>

            <BaseButton
              type="submit"
              variant="primary"
              class="w-full"
              :disabled="authStore.loading || !email.trim() || password.length < 6"
            >
              {{
                authStore.loading
                  ? 'Loading...'
                  : mode === 'signin'
                    ? 'Sign In'
                    : 'Sign Up'
              }}
            </BaseButton>
          </form>
        </div>
      </BaseCard>
    </div>
  </Teleport>
</template>
