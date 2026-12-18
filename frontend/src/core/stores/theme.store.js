import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const THEME_STORAGE_KEY = 'nimjisima_theme'

export const useThemeStore = defineStore('theme', () => {
  const savedTheme =
    typeof window !== 'undefined' ? window.localStorage.getItem(THEME_STORAGE_KEY) : null
  const isDark = ref(savedTheme === 'dark')
  const searchQuery = ref('')

  function applyTheme(dark) {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('dark', dark)
    window.localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light')
  }

  function toggleTheme() {
    isDark.value = !isDark.value
  }

  function initTheme() {
    applyTheme(isDark.value)
  }

  watch(isDark, (dark) => applyTheme(dark))

  return {
    isDark,
    searchQuery,
    toggleTheme,
    initTheme,
  }
})
