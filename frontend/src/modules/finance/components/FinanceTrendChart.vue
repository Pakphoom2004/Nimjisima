<script setup>
import { BarChart3 } from 'lucide-vue-next'
import BaseCard from '@/shared/components/BaseCard.vue'
import LineChart from '@/shared/components/LineChart.vue'
import { useFinanceSummary } from '../composables/useFinanceSummary'
import { formatCurrency } from '@/shared/utils/formatters'

const { store, trendCategories, trendSeries } = useFinanceSummary()
</script>

<template>
  <BaseCard padding="lg" class="flex h-full flex-col justify-between">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-base font-semibold tracking-tight text-ink sm:text-lg">
            แนวโน้มการเงินรายเดือน
          </h2>
          <span
            class="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
          >
            {{ store.liveHistory.length > 0 ? `${store.liveHistory.length} เดือน` : 'ยังไม่มีข้อมูล' }}
          </span>
        </div>
        <p class="mt-1 text-xs text-ink-muted">
          เปรียบเทียบเงินคงเหลือสุทธิ เงินเก็บ และรายจ่ายทั้งหมดแบบเรียลไทม์
        </p>
      </div>

      <div class="flex items-center gap-4 text-right">
        <div>
          <p class="text-[11px] text-ink-muted">อัตราการออมเดือนนี้</p>
          <p class="font-mono text-sm font-semibold text-ink">{{ store.savingsRate }}%</p>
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

    <div v-if="store.liveHistory.length > 0" class="mt-4">
      <LineChart
        :series="trendSeries"
        :categories="trendCategories"
        :height="320"
      />
    </div>

    <div
      v-else
      class="mt-6 flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-muted/50 px-6 text-center"
    >
      <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-ink-muted shadow-soft">
        <BarChart3 class="h-5 w-5" />
      </div>
      <p class="mt-4 text-sm font-medium text-ink">ยังไม่มีข้อมูลการเงินสำหรับแสดงกราฟ</p>
      <p class="mt-1 max-w-sm text-xs text-ink-muted">
        กรอกเงินเดือน เงินเก็บ หรือเพิ่มรายการค่าใช้จ่ายในหน้า Finance เพื่อเริ่มต้น หรือเชื่อมต่อ Supabase เพื่อดึงข้อมูลจริงของคุณ
      </p>
    </div>
  </BaseCard>
</template>
