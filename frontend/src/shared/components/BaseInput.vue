<script setup>
import { ref } from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: '',
  },
  label: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'text',
  },
  placeholder: {
    type: String,
    default: '',
  },
  prefix: {
    type: String,
    default: '',
  },
  theme: {
    type: String,
    default: 'light', // 'light' | 'dark'
  },
  min: {
    type: [Number, String],
    default: undefined,
  },
  step: {
    type: [Number, String],
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue', 'enter'])

const inputRef = ref(null)

function onInput(event) {
  const raw = event.target.value
  if (props.type === 'number') {
    emit('update:modelValue', raw === '' ? 0 : Number(raw))
  } else {
    emit('update:modelValue', raw)
  }
}

function focus() {
  inputRef.value?.focus()
}

defineExpose({ focus })
</script>

<template>
  <label class="block w-full">
    <span
      v-if="label"
      class="mb-1.5 block text-xs font-medium tracking-wide"
      :class="theme === 'dark' ? 'text-neutral-400' : 'text-ink-secondary'"
    >
      {{ label }}
    </span>
    <div
      class="flex items-center rounded-2xl border px-3.5 py-2.5 transition-colors duration-150"
      :class="
        theme === 'dark'
          ? 'border-white/15 bg-white/[0.06] text-white focus-within:border-white/40 focus-within:bg-white/[0.1]'
          : 'border-border-subtle bg-surface-muted text-ink focus-within:border-ink/30 focus-within:bg-surface'
      "
    >
      <span
        v-if="prefix"
        class="mr-1.5 select-none text-sm font-medium"
        :class="theme === 'dark' ? 'text-neutral-400' : 'text-ink-muted'"
      >
        {{ prefix }}
      </span>
      <input
        ref="inputRef"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :min="min"
        :step="step"
        class="w-full bg-transparent text-sm font-medium outline-none"
        :class="
          theme === 'dark'
            ? 'text-white placeholder:text-neutral-500'
            : 'text-ink placeholder:text-ink-muted'
        "
        @input="onInput"
        @keyup.enter="$emit('enter')"
      />
    </div>
  </label>
</template>
