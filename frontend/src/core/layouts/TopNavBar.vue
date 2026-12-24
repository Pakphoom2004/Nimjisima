<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Wallet,
  Plane,
  TrendingUp,
  BookOpen,
  Sparkles,
  Search,
  Sun,
  Moon,
  Bell,
  X,
} from 'lucide-vue-next'
import { getEnabledModules } from '@/core/config/modules.config'
import { useThemeStore } from '@/core/stores/theme.store'
import { useAuthStore } from '@/core/stores/auth.store'
import { useFinanceStore } from '@/modules/finance/stores/finance.store'

const route = useRoute()
const router = useRouter()
const themeStore = useThemeStore()
const authStore = useAuthStore()
const financeStore = useFinanceStore()

const showNotifications = ref(false)
const modules = computed(() => getEnabledModules())

const ICON_MAP = {
  LayoutDashboard,
  Wallet,
  Plane,
  TrendingUp,
  BookOpen,
  Sparkles,
}

function isTabActive(tabRoute) {
  return route.path === tabRoute
}

function navigateTo(tabRoute) {
  router.push(tabRoute)
}
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-border-subtle bg-canvas/85 backdrop-blur-md">
    <div class="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
      <!-- Left: Brand Identity -->
      <button
        type="button"
        class="group flex items-center gap-3 text-left focus:outline-none"
        @click="navigateTo('/')"
      >
        <img
          src="/logo.jpg"
          alt="Nimjisima logo"
          class="h-10 w-10 rounded-full object-cover shadow-soft ring-2 ring-[#0F0F0F]/15 transition-transform duration-200 group-hover:scale-105 dark:ring-white/20"
        />
        <div class="leading-tight">
          <p class="text-[15px] font-semibold tracking-tight text-ink">Nimjisima</p>
          <p class="text-[11px] font-medium text-ink-muted">Personal Space</p>
        </div>
      </button>

      <!-- Center: Config-Driven Pill Navigation -->
      <nav
        aria-label="Primary Navigation"
        class="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-full border border-border-subtle bg-surface p-1.5 shadow-soft md:order-2 md:w-auto"
      >
        <button
          v-for="mod in modules"
          :key="mod.id"
          type="button"
          class="relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 sm:text-[13px]"
          :class="[
            isTabActive(mod.route)
              ? 'bg-[#0F0F0F] text-white shadow-sm dark:bg-white dark:text-[#0F0F0F]'
              : mod.status === 'coming_soon'
                ? 'text-ink-muted hover:bg-surface-muted hover:text-ink-secondary'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-ink',
          ]"
          @click="navigateTo(mod.route)"
        >
          <component :is="ICON_MAP[mod.icon]" class="h-3.5 w-3.5" />
          <span>{{ mod.label }}</span>
          <span
            v-if="mod.status === 'coming_soon'"
            class="ml-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
            :class="
              isTabActive(mod.route)
                ? 'bg-white/15 text-white/80 dark:bg-black/15 dark:text-black/70'
                : 'bg-surface-muted text-ink-muted'
            "
          >
            Soon
          </span>
        </button>
      </nav>

      <!-- Right: Quick Search, Theme Toggle, Notifications & Avatar -->
      <div class="order-2 flex items-center gap-2 md:order-3">
        <!-- Quick Search Pill -->
        <div
          class="hidden items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-2 shadow-soft transition-colors focus-within:border-ink/30 lg:flex"
        >
          <Search class="h-3.5 w-3.5 text-ink-muted" />
          <input
            v-model="themeStore.searchQuery"
            type="text"
            placeholder="ค้นหารายการ..."
            class="w-36 bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none xl:w-44"
          />
          <button
            v-if="themeStore.searchQuery"
            type="button"
            class="text-ink-muted hover:text-ink"
            aria-label="Clear search"
            @click="themeStore.searchQuery = ''"
          >
            <X class="h-3 w-3" />
          </button>
        </div>

        <!-- Dark / Light Mode Toggle -->
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary shadow-soft transition-all hover:bg-surface-muted hover:text-ink"
          :aria-label="themeStore.isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.isDark" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>

        <!-- Notification Bell -->
        <div class="relative">
          <button
            type="button"
            class="relative flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink-secondary shadow-soft transition-all hover:bg-surface-muted hover:text-ink"
            aria-label="Notifications"
            @click="showNotifications = !showNotifications"
          >
            <Bell class="h-4 w-4" />
            <span
              v-if="financeStore.unpaidCount > 0"
              class="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#0F0F0F] ring-2 ring-surface dark:bg-white"
            />
          </button>

          <div
            v-if="showNotifications"
            class="absolute right-0 mt-2 w-72 rounded-3xl border border-border-subtle bg-surface p-4 shadow-elevated"
          >
            <div class="flex items-center justify-between">
              <p class="text-xs font-semibold text-ink">การแจ้งเตือน</p>
              <button
                type="button"
                class="text-xs text-ink-muted hover:text-ink"
                @click="showNotifications = false"
              >
                ปิด
              </button>
            </div>
            <div class="mt-3 space-y-2">
              <div
                v-if="financeStore.unpaidCount > 0"
                class="rounded-2xl bg-surface-muted p-3 text-xs text-ink-secondary"
              >
                คุณมีรายการค้างจ่ายเดือนนี้
                <span class="font-semibold text-ink">{{ financeStore.unpaidCount }} รายการ</span>
                กรุณาตรวจสอบในส่วนเครื่องคิดเลขการเงิน
              </div>
              <div v-else class="rounded-2xl bg-surface-muted p-3 text-xs text-ink-muted">
                จ่ายครบทุกรายการแล้วในเดือนนี้
              </div>
              <div class="flex items-center justify-between px-1 pt-1 text-[11px] text-ink-muted">
                <span>โหมดข้อมูล</span>
                <span class="font-medium text-ink">
                  {{ financeStore.dataSourceLabel }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- User Avatar / Supabase Auth Trigger -->
        <button
          type="button"
          class="relative flex h-9 w-9 select-none items-center justify-center rounded-full bg-[#0F0F0F] text-xs font-semibold text-white shadow-soft ring-2 ring-surface transition-transform hover:scale-105 dark:bg-white dark:text-[#0F0F0F]"
          :title="authStore.isAuthenticated ? `${authStore.userDisplayName} (Connected)` : 'Sign In / Sign Up'"
          @click="authStore.openAuthModal"
        >
          <img
            v-if="authStore.userAvatarUrl"
            :src="authStore.userAvatarUrl"
            alt="User avatar"
            class="h-full w-full rounded-full object-cover"
          />
          <span v-else>{{ authStore.userInitials }}</span>
          <span
            class="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface"
            :class="authStore.isAuthenticated ? 'bg-emerald-500' : 'bg-amber-400'"
          />
        </button>
      </div>
    </div>
  </header>
</template>
