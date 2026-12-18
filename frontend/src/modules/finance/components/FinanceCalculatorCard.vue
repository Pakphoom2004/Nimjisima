<script setup>
import { ref } from 'vue'
import { Plus, Check, Circle, Trash2, Calculator } from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import BaseInput from '@/shared/components/BaseInput.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import { useFinanceStore } from '../stores/finance.store'
import { formatCurrency } from '@/shared/utils/formatters'

const financeStore = useFinanceStore()

const newTitle = ref('')
const newAmount = ref('')
const titleInputRef = ref(null)

async function handleAddExpense() {
  const added = await financeStore.addExpense(newTitle.value, newAmount.value)
  if (added) {
    newTitle.value = ''
    newAmount.value = ''
    titleInputRef.value?.focus()
  }
}

function focusAddInput() {
  titleInputRef.value?.focus()
}

defineExpose({ focusAddInput })
</script>

<template>
  <BaseCard variant="dark" padding="lg" class="flex h-full flex-col justify-between gap-5">
    <!-- Card Header -->
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <div class="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/10 text-white">
          <Calculator class="h-4 w-4" />
        </div>
        <div>
          <h2 class="text-sm font-semibold tracking-tight text-white sm:text-[15px]">
            คำนวณการเงินเดือนนี้
          </h2>
          <p class="text-[11px] text-neutral-400">อัปเดตยอดคงเหลือแบบเรียลไทม์</p>
        </div>
      </div>

      <span class="rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] text-neutral-300">
        {{ financeStore.currentMonth }}
      </span>
    </div>

    <!-- Editable Salary & Savings Inputs -->
    <div class="grid grid-cols-2 gap-3">
      <BaseInput
        :model-value="financeStore.salary"
        label="เงินเดือน (Salary)"
        type="number"
        prefix="฿"
        theme="dark"
        :min="0"
        :step="500"
        @update:model-value="(val) => financeStore.updateBudget({ nextSalary: val })"
      />
      <BaseInput
        :model-value="financeStore.savings"
        label="เงินเก็บ (Savings)"
        type="number"
        prefix="฿"
        theme="dark"
        :min="0"
        :step="500"
        @update:model-value="(val) => financeStore.updateBudget({ nextSavings: val })"
      />
    </div>

    <!-- Quick Add Expense Form -->
    <form class="space-y-2.5 border-y border-white/10 py-4" @submit.prevent="handleAddExpense">
      <p class="text-xs font-medium text-neutral-400">เพิ่มรายการค่าใช้จ่าย</p>
      <div class="grid grid-cols-12 gap-2">
        <div class="col-span-7">
          <BaseInput
            ref="titleInputRef"
            v-model="newTitle"
            placeholder="ชื่อรายการ เช่น ค่ากาแฟ"
            theme="dark"
          />
        </div>
        <div class="col-span-5">
          <BaseInput
            v-model="newAmount"
            type="number"
            prefix="฿"
            placeholder="จำนวนเงิน"
            theme="dark"
            :min="1"
            @enter="handleAddExpense"
          />
        </div>
      </div>
      <BaseButton
        type="submit"
        variant="inverse"
        size="md"
        class="w-full"
        :disabled="!newTitle.trim() || !Number(newAmount)"
      >
        <Plus class="h-4 w-4" />
        <span>เพิ่มรายการ</span>
      </BaseButton>
    </form>

    <!-- Current Month Expense List -->
    <div class="flex min-h-0 flex-1 flex-col">
      <div class="mb-2.5 flex items-center justify-between text-xs">
        <span class="font-medium text-neutral-400">
          รายการเดือนนี้ ({{ financeStore.filteredExpenses.length }})
        </span>
        <span class="font-mono text-neutral-300">
          รวม {{ formatCurrency(financeStore.totalExpenses) }}
        </span>
      </div>

      <div
        v-if="financeStore.filteredExpenses.length > 0"
        class="max-h-[220px] space-y-2 overflow-y-auto pr-1"
      >
        <div
          v-for="item in financeStore.filteredExpenses"
          :key="item.id"
          class="group flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 transition-colors hover:bg-white/[0.08]"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            @click="financeStore.togglePaid(item.id)"
          >
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
              :class="
                item.is_paid
                  ? 'border-white bg-white text-[#0F0F0F]'
                  : 'border-white/30 text-transparent hover:border-white/60'
              "
            >
              <Check v-if="item.is_paid" class="h-3 w-3 stroke-[2.5]" />
              <Circle v-else class="h-3 w-3" />
            </span>

            <span
              class="truncate text-xs font-medium transition-colors sm:text-[13px]"
              :class="item.is_paid ? 'text-neutral-400 line-through' : 'text-white'"
            >
              {{ item.title }}
            </span>
          </button>

          <div class="flex shrink-0 items-center gap-2">
            <span
              class="font-mono text-xs font-medium"
              :class="item.is_paid ? 'text-neutral-500' : 'text-white'"
            >
              {{ formatCurrency(item.amount) }}
            </span>
            <button
              type="button"
              class="rounded-full p-1 text-neutral-500 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Delete expense"
              @click="financeStore.removeExpense(item.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div
        v-else
        class="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-white/15 py-6 text-xs text-neutral-500"
      >
        ยังไม่มีรายการค่าใช้จ่ายในเดือนนี้
      </div>
    </div>

    <!-- Real-time Remaining Footer -->
    <div class="flex items-center justify-between rounded-2xl bg-white/[0.08] px-4 py-3">
      <span class="text-xs text-neutral-300">คงเหลือสุทธิหลังหักทั้งหมด</span>
      <span
        class="font-mono text-base font-semibold"
        :class="financeStore.remainingBalance < 0 ? 'text-neutral-300 underline decoration-dotted' : 'text-white'"
      >
        {{ formatCurrency(financeStore.remainingBalance) }}
      </span>
    </div>
  </BaseCard>
</template>
