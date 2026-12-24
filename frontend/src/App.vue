<script setup>
import { onMounted } from 'vue'
import MainLayout from '@/core/layouts/MainLayout.vue'
import AuthModal from '@/core/components/AuthModal.vue'
import { useThemeStore } from '@/core/stores/theme.store'
import { useAuthStore } from '@/core/stores/auth.store'

const themeStore = useThemeStore()
const authStore = useAuthStore()

onMounted(async () => {
  themeStore.initTheme()
  await authStore.initAuth()
})
</script>

<template>
  <MainLayout />
  <AuthModal />
</template>
