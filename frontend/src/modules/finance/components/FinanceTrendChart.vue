<script setup>
import { BarChart3 } from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import LineChart from '@/shared/components/LineChart.vue'
import { useFinanceSummary } from '../composables/useFinanceSummary'
import { formatCurrency } from '@/shared/utils/formatters'

const { store, hasYearlyChartData, trendCategories, trendSeries } = useFinanceSummary()
</script>

<template>
  <BaseCard padding="lg" class="flex flex-col gap-4">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-base font-semibold tracking-tight text-ink sm:text-lg">
            แนวโน้มการเงินรายปี
          </h2>
          <span
            class="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary"
          >
            ปี {{ store.selectedYear }} · 12 เดือน
          </span>
        </div>
        <p class="mt-1 text-xs text-ink-muted">
          เปรียบเทียบเงินคงเหลือสุทธิ เงินเก็บสะสม และรายจ่ายทั้งหมดตลอด 12 เดือนในปี {{ store.selectedYear }}
        </p>
      </div>

      <div class="flex items-center gap-4 text-right">
        <div>
          <p class="text-[11px] text-ink-muted">เงินเก็บสะสมรวม</p>
          <p class="font-mono text-sm font-semibold text-ink">
            {{ formatCurrency(store.cumulativeSavings) }}
          </p>
        </div>
        <div class="h-7 w-px bg-border-subtle" />
        <div>
          <p class="text-[11px] text-ink-muted">จ่ายแล้วเดือนนี้</p>
          <p class="font-mono text-sm font-semibold text-ink">
            {{ formatCurrency(store.paidAmount) }}
          </p>
        </div>
      </div>
    </div>

    <div v-if="hasYearlyChartData">
      <LineChart
        :series="trendSeries"
        :categories="trendCategories"
        :height="320"
      />
    </div>

    <div
      v-else
      class="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-muted/50 px-6 text-center"
    >
      <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-ink-muted shadow-soft">
        <BarChart3 class="h-5 w-5" />
      </div>
      <p class="mt-4 text-sm font-medium text-ink">
        ยังไม่มีข้อมูลการเงินในปี {{ store.selectedYear }}
      </p>
      <p class="mt-1 max-w-sm text-xs text-ink-muted">
        กรอกเงินเดือน ยืนยันเงินเก็บ หรือเพิ่มรายการค่าใช้จ่ายในหน้า Finance เพื่อแสดงกราฟครบ 12 เดือนของปีนี้
      </p>
    </div>
  </BaseCard>
</template>
