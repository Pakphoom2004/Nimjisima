<script setup>
import { onMounted } from 'vue'
import MainLayout from '@/core/layouts/MainLayout.vue'
import { useThemeStore } from '@/core/stores/theme.store'

const themeStore = useThemeStore()

onMounted(() => {
  themeStore.initTheme()
})
</script>

<template>
  <MainLayout />
</template>
