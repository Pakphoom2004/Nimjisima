<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'primary', // 'primary' | 'secondary' | 'ghost' | 'inverse'
  },
  size: {
    type: String,
    default: 'md', // 'sm' | 'md' | 'lg'
  },
  type: {
    type: String,
    default: 'button',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const variantClasses = computed(() => {
  const map = {
    primary:
      'bg-[#0F0F0F] text-white hover:bg-[#262626] dark:bg-white dark:text-[#0F0F0F] dark:hover:bg-neutral-200 shadow-soft',
    secondary:
      'bg-surface text-ink border border-border-subtle hover:bg-surface-muted',
    ghost: 'bg-transparent text-ink-secondary hover:bg-surface-muted hover:text-ink',
    inverse: 'bg-white text-[#0F0F0F] hover:bg-neutral-200',
  }
  return map[props.variant] || map.primary
})

const sizeClasses = computed(() => {
  const map = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-5 py-3 text-sm',
  }
  return map[props.size] || map.md
})
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
    :class="[variantClasses, sizeClasses]"
  >
    <slot />
  </button>
</template>
