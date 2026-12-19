<script setup>
import { ref, watch, computed } from 'vue'
import {
  Plus,
  Check,
  Circle,
  Trash2,
  Calculator,
  PiggyBank,
  Pencil,
  Star,
  X,
} from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import BaseInput from '@/shared/components/BaseInput.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import { useFinanceStore } from '../stores/finance.store'
import { formatCurrency } from '@/shared/utils/formatters'

const financeStore = useFinanceStore()

// --- Savings Confirm & Edit State ---
const isEditingSavings = ref(false)
const draftSavings = ref('')
const hasManuallyEditedDraft = ref(false)

// Keep draftSavings synced with 10% suggestion while unconfirmed (unless user typed a custom number)
watch(
  () => [financeStore.salary, financeStore.currentMonth],
  () => {
    if (!financeStore.isSavingsConfirmed && !hasManuallyEditedDraft.value) {
      draftSavings.value =
        financeStore.recommendedSavings > 0 ? financeStore.recommendedSavings : ''
    }
  },
  { immediate: true }
)

// Reset local editing state when switching months
watch(
  () => financeStore.currentMonth,
  () => {
    isEditingSavings.value = false
    hasManuallyEditedDraft.value = false
    draftSavings.value = financeStore.isSavingsConfirmed
      ? financeStore.savings
      : financeStore.recommendedSavings > 0
        ? financeStore.recommendedSavings
        : ''
  }
)

const showSavingsEditor = computed(
  () => !financeStore.isSavingsConfirmed || isEditingSavings.value
)

const canConfirmSavings = computed(() => {
  const num = Number(draftSavings.value)
  return draftSavings.value !== '' && Number.isFinite(num) && num >= 0
})

function onDraftSavingsInput(val) {
  hasManuallyEditedDraft.value = true
  draftSavings.value = val
}

function applyTenPercentSuggestion() {
  hasManuallyEditedDraft.value = false
  draftSavings.value = financeStore.recommendedSavings
  isEditingSavings.value = true
}

function startEditingSavings() {
  draftSavings.value = financeStore.savings
  hasManuallyEditedDraft.value = true
  isEditingSavings.value = true
}

function cancelEditingSavings() {
  isEditingSavings.value = false
  hasManuallyEditedDraft.value = false
  draftSavings.value = financeStore.savings
}

async function handleConfirmSavings() {
  if (!canConfirmSavings.value) return
  await financeStore.confirmSavings(Number(draftSavings.value))
  isEditingSavings.value = false
  hasManuallyEditedDraft.value = false
}

// --- Add Expense Form State ---
const newTitle = ref('')
const newAmount = ref('')
const newIsRecurring = ref(false)
const titleInputRef = ref(null)

async function handleAddExpense() {
  const added = await financeStore.addExpense(
    newTitle.value,
    newAmount.value,
    newIsRecurring.value
  )
  if (added) {
    newTitle.value = ''
    newAmount.value = ''
    newIsRecurring.value = false
    titleInputRef.value?.focus()
  }
}

// --- Inline Expense Amount Editing ---
const editingExpenseId = ref(null)
const editingExpenseAmount = ref('')

function startEditExpense(item) {
  editingExpenseId.value = item.id
  editingExpenseAmount.value = item.amount
}

function cancelEditExpense() {
  editingExpenseId.value = null
  editingExpenseAmount.value = ''
}

async function saveEditExpense(expenseId) {
  const updated = await financeStore.updateExpenseAmount(expenseId, editingExpenseAmount.value)
  if (updated) {
    cancelEditExpense()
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

    <!-- Salary Input -->
    <BaseInput
      :model-value="financeStore.salary || ''"
      label="เงินเดือน (Salary)"
      type="number"
      prefix="฿"
      placeholder="กรอกเงินเดือน เช่น 8000"
      theme="dark"
      :min="0"
      :step="500"
      @update:model-value="(val) => financeStore.updateSalary(val)"
    />

    <!-- 10% Savings Recommendation + Confirm / Edit Panel -->
    <div class="rounded-2xl border border-white/12 bg-white/[0.04] p-3.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 text-xs font-medium text-neutral-300">
          <PiggyBank class="h-3.5 w-3.5 text-neutral-300" />
          <span>เงินออมรายเดือน (Savings)</span>
        </div>

        <span
          v-if="financeStore.isSavingsConfirmed && !isEditingSavings"
          class="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white"
        >
          <Check class="h-2.5 w-2.5 stroke-[2.5]" />
          ยืนยันแล้ว ({{ financeStore.savingsRate }}%)
        </span>
        <span
          v-else-if="financeStore.recommendedSavings > 0"
          class="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-neutral-300"
        >
          แนะนำ 10%: {{ formatCurrency(financeStore.recommendedSavings) }}
        </span>
      </div>

      <!-- Confirmed Savings View -->
      <div
        v-if="!showSavingsEditor"
        class="mt-3 flex items-center justify-between gap-2"
      >
        <div>
          <p class="font-mono text-xl font-semibold text-white">
            {{ formatCurrency(financeStore.savings) }}
          </p>
          <button
            v-if="
              financeStore.recommendedSavings > 0 &&
              financeStore.recommendedSavings !== financeStore.savings
            "
            type="button"
            class="mt-1 text-[11px] text-neutral-400 underline decoration-dotted underline-offset-2 transition-colors hover:text-white"
            @click="applyTenPercentSuggestion"
          >
            ปรับเป็น 10% ({{ formatCurrency(financeStore.recommendedSavings) }})
          </button>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/15"
          @click="startEditingSavings"
        >
          <Pencil class="h-3 w-3" />
          <span>แก้ไข</span>
        </button>
      </div>

      <!-- Draft / Edit Savings View (Requires Confirm before deducting) -->
      <div v-else class="mt-2.5 space-y-2.5">
        <p class="text-[11px] leading-relaxed text-neutral-400">
          <template v-if="financeStore.recommendedSavings > 0">
            คำนวณออม 10% ได้
            <button
              type="button"
              class="font-mono font-semibold text-white underline decoration-dotted underline-offset-2"
              @click="applyTenPercentSuggestion"
            >
              {{ formatCurrency(financeStore.recommendedSavings) }}
            </button>
            · กดยืนยันเพื่อหักเก็บเงินออม (หรือแก้ไขตัวเลขได้)
          </template>
          <template v-else>
            กรอกเงินเดือนด้านบนเพื่อคำนวณออม 10% อัตโนมัติ หรือระบุจำนวนเอง
          </template>
        </p>

        <div class="flex items-center gap-2">
          <div class="flex-1">
            <BaseInput
              :model-value="draftSavings"
              type="number"
              prefix="฿"
              placeholder="จำนวนเงินออม"
              theme="dark"
              :min="0"
              @update:model-value="onDraftSavingsInput"
              @enter="handleConfirmSavings"
            />
          </div>

          <BaseButton
            variant="inverse"
            size="md"
            :disabled="!canConfirmSavings"
            @click="handleConfirmSavings"
          >
            <Check class="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Confirm</span>
          </BaseButton>

          <button
            v-if="isEditingSavings && financeStore.isSavingsConfirmed"
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Cancel edit savings"
            @click="cancelEditingSavings"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- Cumulative Savings Across Previous Months -->
      <div class="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
        <span class="text-neutral-400">
          เงินเก็บสะสมรวม (ก่อนหน้า {{ formatCurrency(financeStore.previousSavings) }})
        </span>
        <span class="font-mono font-semibold text-white">
          {{ formatCurrency(financeStore.cumulativeSavings) }}
        </span>
      </div>
    </div>

    <!-- Quick Add Expense Form -->
    <form class="space-y-2.5 border-y border-white/10 py-4" @submit.prevent="handleAddExpense">
      <div class="flex items-center justify-between">
        <p class="text-xs font-medium text-neutral-400">เพิ่มรายการค่าใช้จ่าย</p>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] transition-colors"
          :class="
            newIsRecurring
              ? 'bg-amber-400/15 text-amber-300'
              : 'text-neutral-500 hover:text-neutral-300'
          "
          title="ติดดาวเพื่อให้รายการนี้แสดงอัตโนมัติในเดือนถัดไป"
          @click="newIsRecurring = !newIsRecurring"
        >
          <Star
            class="h-3 w-3"
            :class="newIsRecurring ? 'fill-amber-400 text-amber-400' : ''"
          />
          <span>ประจำทุกเดือน</span>
        </button>
      </div>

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
        class="max-h-[240px] space-y-2 overflow-y-auto pr-1"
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

          <div class="flex shrink-0 items-center gap-1.5">
            <!-- Star Recurring Toggle -->
            <button
              type="button"
              class="rounded-full p-1 transition-colors hover:bg-white/10"
              :title="
                item.is_recurring
                  ? 'รายการประจำ (แสดงอัตโนมัติเดือนถัดไป) · คลิกเพื่อยกเลิก'
                  : 'ติดดาวเพื่อให้แสดงอัตโนมัติในเดือนถัดไป'
              "
              @click="financeStore.toggleRecurring(item.id)"
            >
              <Star
                class="h-3.5 w-3.5 transition-colors"
                :class="
                  item.is_recurring
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-neutral-500 hover:text-neutral-300'
                "
              />
            </button>

            <!-- Inline Edit Amount -->
            <template v-if="editingExpenseId === item.id">
              <input
                v-model="editingExpenseAmount"
                type="number"
                min="1"
                class="w-20 rounded-xl border border-white/30 bg-white/10 px-2 py-1 text-right font-mono text-xs text-white outline-none"
                @keyup.enter="saveEditExpense(item.id)"
                @keyup.escape="cancelEditExpense"
              />
              <button
                type="button"
                class="rounded-full bg-white p-1 text-[#0F0F0F] hover:bg-neutral-200"
                aria-label="Save amount"
                @click="saveEditExpense(item.id)"
              >
                <Check class="h-3 w-3 stroke-[2.5]" />
              </button>
              <button
                type="button"
                class="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
                aria-label="Cancel edit"
                @click="cancelEditExpense"
              >
                <X class="h-3 w-3" />
              </button>
            </template>

            <template v-else>
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 font-mono text-xs font-medium transition-colors hover:bg-white/10"
                :class="item.is_paid ? 'text-neutral-500' : 'text-white'"
                title="คลิกเพื่อแก้ไขจำนวนเงิน"
                @click="startEditExpense(item)"
              >
                <span>{{ formatCurrency(item.amount) }}</span>
                <Pencil class="h-2.5 w-2.5 text-neutral-500 opacity-0 transition-opacity group-hover:opacity-100" />
              </button>

              <button
                type="button"
                class="rounded-full p-1 text-red-400 transition-colors hover:bg-red-500/15 hover:text-red-300"
                aria-label="Delete expense"
                @click="financeStore.removeExpense(item.id)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </template>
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
        :class="
          financeStore.remainingBalance < 0
            ? 'text-neutral-300 underline decoration-dotted'
            : 'text-white'
        "
      >
        {{ formatCurrency(financeStore.remainingBalance) }}
      </span>
    </div>
  </BaseCard>
</template>
