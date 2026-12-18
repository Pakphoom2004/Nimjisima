<script setup>
import TopNavBar from './TopNavBar.vue'
</script>

<template>
  <div class="min-h-screen bg-canvas text-ink transition-colors duration-200">
    <TopNavBar />
    <main class="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <RouterView />
    </main>
  </div>
</template>
