<script setup>
import { onMounted, ref } from 'vue'
import { Check, Circle, Trash2, Calendar, Database, Star, Pencil, X } from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import FinanceCalculatorCard from '../components/FinanceCalculatorCard.vue'
import FinanceTrendChart from '../components/FinanceTrendChart.vue'
import { useFinanceStore } from '../stores/finance.store'
import { formatCurrency } from '@/shared/utils/formatters'

const store = useFinanceStore()
const filterStatus = ref('all') // 'all' | 'unpaid' | 'paid' | 'recurring'

const editingExpenseId = ref(null)
const editingExpenseAmount = ref('')

function getDisplayedExpenses() {
  if (filterStatus.value === 'paid') {
    return store.filteredExpenses.filter((e) => e.is_paid)
  }
  if (filterStatus.value === 'unpaid') {
    return store.filteredExpenses.filter((e) => !e.is_paid)
  }
  if (filterStatus.value === 'recurring') {
    return store.filteredExpenses.filter((e) => e.is_recurring)
  }
  return store.filteredExpenses
}

function handleMonthChange(event) {
  if (event.target.value) {
    cancelEditExpense()
    store.loadMonth(event.target.value)
  }
}

function startEditExpense(item) {
  editingExpenseId.value = item.id
  editingExpenseAmount.value = item.amount
}

function cancelEditExpense() {
  editingExpenseId.value = null
  editingExpenseAmount.value = ''
}

async function saveEditExpense(expenseId) {
  const ok = await store.updateExpenseAmount(expenseId, editingExpenseAmount.value)
  if (ok) {
    cancelEditExpense()
  }
}

onMounted(() => {
  if (!store.initialized) {
    store.loadMonth()
  }
})
</script>

<template>
  <section class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-medium uppercase tracking-widest text-ink-muted">
          Finance Module
        </p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-ink">
          การเงินและรายจ่ายรายเดือน
        </h1>
        <p class="mt-1 text-sm text-ink-secondary">
          จัดการเงินเดือน เงินออม 10% และติดดาวรายการประจำเพื่อแสดงอัตโนมัติในเดือนถัดไป
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <label
          class="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink shadow-soft"
        >
          <Calendar class="h-3.5 w-3.5 text-ink-muted" />
          <input
            type="month"
            :value="store.currentMonth"
            class="bg-transparent font-mono text-xs outline-none"
            @change="handleMonthChange"
          />
        </label>

        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-muted px-3.5 py-2 text-xs font-medium text-ink-secondary"
        >
          <Database class="h-3.5 w-3.5" />
          {{ store.dataSourceLabel }}
        </span>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <!-- Left Column: Full Expense Breakdown + Chart -->
      <div class="space-y-5 lg:col-span-8">
        <BaseCard padding="lg">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-semibold text-ink">รายละเอียดค่าใช้จ่าย</h2>
              <p class="text-xs text-ink-muted">
                จ่ายแล้ว {{ formatCurrency(store.paidAmount) }} · ค้างจ่าย
                {{ formatCurrency(store.unpaidAmount) }}
                <span v-if="store.recurringCount > 0">
                  · ติดดาวประจำ {{ store.recurringCount }} รายการ
                </span>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-1 rounded-full bg-surface-muted p-1">
              <button
                v-for="tab in [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'unpaid', label: 'ค้างจ่าย' },
                  { id: 'paid', label: 'จ่ายแล้ว' },
                  { id: 'recurring', label: 'ติดดาวประจำ' },
                ]"
                :key="tab.id"
                type="button"
                class="rounded-full px-3 py-1 text-xs font-medium transition-colors"
                :class="
                  filterStatus === tab.id
                    ? 'bg-[#0F0F0F] text-white dark:bg-white dark:text-[#0F0F0F]'
                    : 'text-ink-secondary hover:text-ink'
                "
                @click="filterStatus = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <div class="mt-4 divide-y divide-border-subtle">
            <div
              v-for="item in getDisplayedExpenses()"
              :key="item.id"
              class="group flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div class="flex min-w-0 flex-1 items-center gap-2.5">
                <button
                  type="button"
                  class="flex min-w-0 items-center gap-3 text-left"
                  @click="store.togglePaid(item.id)"
                >
                  <span
                    class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                    :class="
                      item.is_paid
                        ? 'border-[#0F0F0F] bg-[#0F0F0F] text-white dark:border-white dark:bg-white dark:text-[#0F0F0F]'
                        : 'border-ink-muted/40 text-transparent'
                    "
                  >
                    <Check v-if="item.is_paid" class="h-3 w-3 stroke-[2.5]" />
                    <Circle v-else class="h-3 w-3" />
                  </span>
                  <span
                    class="truncate text-sm font-medium"
                    :class="item.is_paid ? 'text-ink-muted line-through' : 'text-ink'"
                  >
                    {{ item.title }}
                  </span>
                </button>

                <span
                  v-if="item.is_recurring"
                  class="hidden shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400 sm:inline-flex"
                >
                  ประจำทุกเดือน
                </span>
              </div>

              <div class="flex items-center gap-2 sm:gap-3">
                <!-- Star Recurring Button -->
                <button
                  type="button"
                  class="rounded-full p-1.5 transition-colors hover:bg-surface-muted"
                  :title="
                    item.is_recurring
                      ? 'รายการประจำ (แสดงอัตโนมัติในเดือนถัดไป) · คลิกเพื่อยกเลิก'
                      : 'ติดดาวเพื่อให้แสดงอัตโนมัติในเดือนถัดไป'
                  "
                  @click="store.toggleRecurring(item.id)"
                >
                  <Star
                    class="h-4 w-4 transition-colors"
                    :class="
                      item.is_recurring
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-ink-muted hover:text-ink'
                    "
                  />
                </button>

                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  :class="
                    item.is_paid
                      ? 'bg-surface-muted text-ink-muted'
                      : 'bg-[#0F0F0F] text-white dark:bg-white dark:text-[#0F0F0F]'
                  "
                >
                  {{ item.is_paid ? 'จ่ายแล้ว' : 'ค้างจ่าย' }}
                </span>

                <!-- Inline Editable Amount -->
                <template v-if="editingExpenseId === item.id">
                  <div class="flex items-center gap-1.5">
                    <input
                      v-model="editingExpenseAmount"
                      type="number"
                      min="1"
                      class="w-24 rounded-xl border border-ink/30 bg-surface-muted px-2.5 py-1 text-right font-mono text-sm font-semibold text-ink outline-none"
                      @keyup.enter="saveEditExpense(item.id)"
                      @keyup.escape="cancelEditExpense"
                    />
                    <button
                      type="button"
                      class="rounded-full bg-[#0F0F0F] p-1.5 text-white hover:bg-[#262626] dark:bg-white dark:text-[#0F0F0F]"
                      aria-label="Save amount"
                      @click="saveEditExpense(item.id)"
                    >
                      <Check class="h-3.5 w-3.5 stroke-[2.5]" />
                    </button>
                    <button
                      type="button"
                      class="rounded-full p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                      aria-label="Cancel edit"
                      @click="cancelEditExpense"
                    >
                      <X class="h-3.5 w-3.5" />
                    </button>
                  </div>
                </template>

                <template v-else>
                  <button
                    type="button"
                    class="inline-flex min-w-[84px] items-center justify-end gap-1.5 rounded-xl px-2 py-1 text-right font-mono text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
                    title="คลิกเพื่อแก้ไขจำนวนเงิน"
                    @click="startEditExpense(item)"
                  >
                    <span>{{ formatCurrency(item.amount) }}</span>
                    <Pencil class="h-3 w-3 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>

                  <button
                    type="button"
                    class="rounded-full p-1.5 text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                    aria-label="Delete item"
                    @click="store.removeExpense(item.id)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </template>
              </div>
            </div>

            <p
              v-if="getDisplayedExpenses().length === 0"
              class="py-8 text-center text-sm text-ink-muted"
            >
              ไม่พบรายการในหมวดนี้
            </p>
          </div>
        </BaseCard>

        <FinanceTrendChart />
      </div>

      <!-- Right Column: Real-Time Calculator -->
      <div class="lg:col-span-4">
        <FinanceCalculatorCard />
      </div>
    </div>
  </section>
</template>
