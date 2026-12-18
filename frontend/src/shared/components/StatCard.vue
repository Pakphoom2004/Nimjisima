<script setup>
import BaseCard from './BaseCard.vue'

defineProps({
  label: {
    type: String,
    required: true,
  },
  value: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
  variant: {
    type: String,
    default: 'light', // 'light' | 'dark'
  },
})
</script>

<template>
  <BaseCard :variant="variant" hoverable class="flex h-full flex-col justify-between gap-4">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p
          class="text-xs font-medium tracking-wide"
          :class="variant === 'dark' ? 'text-neutral-400' : 'text-ink-secondary'"
        >
          {{ label }}
        </p>
        <p
          class="mt-2 truncate font-mono text-2xl font-semibold tracking-tight sm:text-[1.7rem]"
          :class="variant === 'dark' ? 'text-white' : 'text-ink'"
        >
          {{ value }}
        </p>
      </div>

      <div
        v-if="$slots.icon"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
        :class="
          variant === 'dark'
            ? 'bg-white/10 text-white'
            : 'bg-surface-muted text-ink'
        "
      >
        <slot name="icon" />
      </div>
    </div>

    <div class="mt-auto">
      <slot name="footer">
        <p
          v-if="subtitle"
          class="text-xs"
          :class="variant === 'dark' ? 'text-neutral-400' : 'text-ink-muted'"
        >
          {{ subtitle }}
        </p>
      </slot>
    </div>
  </BaseCard>
</template>
