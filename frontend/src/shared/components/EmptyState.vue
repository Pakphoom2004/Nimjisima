<script setup>
import BaseCard from './BaseCard.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  badge: {
    type: String,
    default: 'Coming Soon',
  },
})
</script>

<template>
  <BaseCard padding="lg" class="mx-auto max-w-xl text-center">
    <div
      class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-ink"
    >
      <slot name="icon" />
    </div>

    <div v-if="badge" class="mt-5">
      <span
        class="inline-flex items-center rounded-full border border-border-subtle bg-surface-muted px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-ink-secondary"
      >
        {{ badge }}
      </span>
    </div>

    <h2 class="mt-3 text-xl font-semibold tracking-tight text-ink">
      {{ title }}
    </h2>
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">
      {{ description }}
    </p>

    <div v-if="$slots.action" class="mt-6 flex justify-center">
      <slot name="action" />
    </div>
  </BaseCard>
</template>
