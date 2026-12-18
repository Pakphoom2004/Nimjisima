<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'light', // 'light' | 'dark'
    validator: (val) => ['light', 'dark'].includes(val),
  },
  padding: {
    type: String,
    default: 'md', // 'none' | 'sm' | 'md' | 'lg'
  },
  hoverable: {
    type: Boolean,
    default: false,
  },
})

const paddingClasses = computed(() => {
  const map = {
    none: '',
    sm: 'p-4 sm:p-5',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-7',
  }
  return map[props.padding] || map.md
})

const variantClasses = computed(() =>
  props.variant === 'dark'
    ? 'bg-[#0F0F0F] text-white border border-white/10 shadow-elevated'
    : 'bg-surface text-ink border border-border-subtle shadow-soft'
)
</script>

<template>
  <div
    class="rounded-3xl transition-all duration-200"
    :class="[
      variantClasses,
      paddingClasses,
      hoverable ? 'hover:-translate-y-0.5 hover:shadow-elevated' : '',
    ]"
  >
    <slot />
  </div>
</template>
