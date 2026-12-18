<script setup>
import { onMounted, ref } from 'vue'
import { Check, Circle, Trash2, Calendar, Database } from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import FinanceCalculatorCard from '../components/FinanceCalculatorCard.vue'
import FinanceTrendChart from '../components/FinanceTrendChart.vue'
import { useFinanceStore } from '../stores/finance.store'
import { formatCurrency } from '@/shared/utils/formatters'

const store = useFinanceStore()
const filterStatus = ref('all') // 'all' | 'unpaid' | 'paid'

function getDisplayedExpenses() {
  if (filterStatus.value === 'paid') {
    return store.filteredExpenses.filter((e) => e.is_paid)
  }
  if (filterStatus.value === 'unpaid') {
    return store.filteredExpenses.filter((e) => !e.is_paid)
  }
  return store.filteredExpenses
}

function handleMonthChange(event) {
  if (event.target.value) {
    store.loadMonth(event.target.value)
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
          จัดการเงินเดือน เงินเก็บ และติดตามสถานะการชำระค่าใช้จ่ายในแต่ละเดือน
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
              </p>
            </div>

            <div class="flex items-center gap-1 rounded-full bg-surface-muted p-1">
              <button
                v-for="tab in [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'unpaid', label: 'ค้างจ่าย' },
                  { id: 'paid', label: 'จ่ายแล้ว' },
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
              class="flex items-center justify-between gap-3 py-3"
            >
              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-3 text-left"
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

              <div class="flex items-center gap-3">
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
                <span class="min-w-[84px] text-right font-mono text-sm font-semibold text-ink">
                  {{ formatCurrency(item.amount) }}
                </span>
                <button
                  type="button"
                  class="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                  aria-label="Delete item"
                  @click="store.removeExpense(item.id)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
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
