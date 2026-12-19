<script setup>
import { ref, onMounted } from 'vue'
import {
  Wallet,
  Banknote,
  PiggyBank,
  Receipt,
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
  MapPin,
  Wind,
  Sparkles,
} from 'lucide-vue-next'
import StatCard from '@/shared/components/StatCard.vue'
import LineChart from '@/shared/components/LineChart.vue'
import FinanceTrendChart from '@/modules/finance/components/FinanceTrendChart.vue'
import TripSummaryCard from '@/modules/trip/components/TripSummaryCard.vue'
import { useFinanceSummary } from '@/modules/finance/composables/useFinanceSummary'
import { useWeather } from '@/shared/composables/useWeather'
import { formatCurrency, formatThaiDate } from '@/shared/utils/formatters'
import { getTodayLuckyColors } from '@/shared/utils/luckyColors'

const { store, summaryHeadline, balanceSparklineSeries, balanceDeltaPercent } = useFinanceSummary()
const weather = useWeather()

const today = new Date()
const todayLabel = formatThaiDate(today)
const luckyColors = getTodayLuckyColors(today)
const showLuckyPopover = ref(false)

const WEATHER_ICONS = {
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
}

onMounted(() => {
  if (!store.initialized) {
    store.loadMonth()
  }
})
</script>

<template>
  <section class="space-y-6">
    <!-- Dashboard Header -->
    <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div>
        <p class="text-xs font-medium uppercase tracking-widest text-ink-muted">
          {{ todayLabel }}
        </p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Dashboard
        </h1>
        <p class="mt-1.5 text-sm text-ink-secondary">
          {{ summaryHeadline }}
        </p>
      </div>

      <!-- Right Controls: Weather + PM2.5 Pill & Lucky Color Pill -->
      <div class="flex flex-wrap items-center gap-2.5">
        <!-- Weather & PM2.5 Pill -->
        <button
          type="button"
          class="inline-flex items-center gap-2.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink shadow-soft transition-all hover:bg-surface-muted"
          title="คลิกเพื่ออัปเดตสภาพอากาศและค่า PM2.5 จาก Open-Meteo"
          @click="weather.refresh"
        >
          <component
            :is="WEATHER_ICONS[weather.iconName.value] || CloudSun"
            class="h-4 w-4 text-ink"
          />
          <span class="font-mono text-sm font-semibold">
            {{ weather.temperature.value !== null ? `${weather.temperature.value}°C` : '--°C' }}
          </span>
          <span class="hidden text-ink-secondary sm:inline">{{ weather.condition.value }}</span>

          <!-- PM2.5 Readout -->
          <span
            class="inline-flex items-center gap-1.5 border-l border-border-subtle pl-2.5 text-xs"
            :title="weather.pm25Level.value.label ? `PM2.5: ${weather.pm25Level.value.label}` : 'ค่าฝุ่น PM2.5'"
          >
            <Wind class="h-3.5 w-3.5 text-ink-muted" />
            <span class="h-2 w-2 rounded-full" :class="weather.pm25Level.value.dotClass" />
            <span class="font-mono font-semibold text-ink">
              {{ weather.pm25.value !== null ? `PM2.5 ${weather.pm25.value}` : 'PM2.5 --' }}
            </span>
          </span>

          <span class="inline-flex items-center gap-1 border-l border-border-subtle pl-2.5 text-[11px] text-ink-muted">
            <MapPin class="h-3 w-3" />
            {{ weather.locationName.value }}
          </span>
        </button>

        <!-- Daily Lucky Color Pill -->
        <div class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink shadow-soft transition-all hover:bg-surface-muted"
            title="คลิกเพื่อดูรายละเอียดสีมงคลประจำวัน"
            @click="showLuckyPopover = !showLuckyPopover"
          >
            <Sparkles class="h-3.5 w-3.5 text-ink-secondary" />
            <span class="text-ink-secondary">สีมงคล</span>
            <span class="flex items-center -space-x-1">
              <span
                v-for="color in luckyColors.highlights"
                :key="color.name"
                class="h-3.5 w-3.5 rounded-full ring-2 ring-surface"
                :style="{ backgroundColor: color.hex }"
                :title="color.name"
              />
            </span>
            <span class="hidden font-medium text-ink sm:inline">
              {{ luckyColors.highlights.map((c) => c.name).join(' · ') }}
            </span>
          </button>

          <!-- Lucky Color Details Popover -->
          <div
            v-if="showLuckyPopover"
            class="absolute right-0 z-20 mt-2 w-72 rounded-3xl border border-border-subtle bg-surface p-4 shadow-elevated"
          >
            <div class="flex items-center justify-between border-b border-border-subtle pb-2.5">
              <div>
                <p class="text-xs font-semibold text-ink">สีมงคลประจำ{{ luckyColors.dayName }}</p>
                <p class="text-[11px] text-ink-muted">สีเสริมดวงรายวัน</p>
              </div>
              <button
                type="button"
                class="text-xs text-ink-muted hover:text-ink"
                @click="showLuckyPopover = false"
              >
                ปิด
              </button>
            </div>

            <div class="mt-3 space-y-2.5 text-xs">
              <div class="flex items-center justify-between rounded-2xl bg-surface-muted px-3 py-2">
                <span class="text-ink-secondary">การงาน</span>
                <div class="flex items-center gap-2">
                  <span class="font-medium text-ink">{{ luckyColors.work.label }}</span>
                  <span class="flex items-center gap-1">
                    <span
                      v-for="hex in luckyColors.work.colors"
                      :key="hex"
                      class="h-3 w-3 rounded-full ring-1 ring-black/10"
                      :style="{ backgroundColor: hex }"
                    />
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between rounded-2xl bg-surface-muted px-3 py-2">
                <span class="text-ink-secondary">การเงิน / โชคลาภ</span>
                <div class="flex items-center gap-2">
                  <span class="font-medium text-ink">{{ luckyColors.finance.label }}</span>
                  <span class="flex items-center gap-1">
                    <span
                      v-for="hex in luckyColors.finance.colors"
                      :key="hex"
                      class="h-3 w-3 rounded-full ring-1 ring-black/10"
                      :style="{ backgroundColor: hex }"
                    />
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between rounded-2xl bg-surface-muted px-3 py-2">
                <span class="text-ink-secondary">ความรัก / เมตตา</span>
                <div class="flex items-center gap-2">
                  <span class="font-medium text-ink">{{ luckyColors.love.label }}</span>
                  <span class="flex items-center gap-1">
                    <span
                      v-for="hex in luckyColors.love.colors"
                      :key="hex"
                      class="h-3 w-3 rounded-full ring-1 ring-black/10"
                      :style="{ backgroundColor: hex }"
                    />
                  </span>
                </div>
              </div>

              <div class="flex items-center justify-between rounded-2xl border border-dashed border-border-subtle px-3 py-2">
                <span class="text-ink-muted">สีกาลกิณี (ควรเลี่ยง)</span>
                <div class="flex items-center gap-2">
                  <span class="font-medium text-ink-secondary">{{ luckyColors.avoid.label }}</span>
                  <span class="flex items-center gap-1">
                    <span
                      v-for="hex in luckyColors.avoid.colors"
                      :key="hex"
                      class="h-3 w-3 rounded-full opacity-70 ring-1 ring-black/10"
                      :style="{ backgroundColor: hex }"
                    />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Row 1: 4 KPI Summary Cards (Bento Grid) -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <!-- Card 1: Solid Black Highlight Card (Remaining Balance + Sparkline) -->
      <StatCard
        variant="dark"
        label="เงินคงเหลือสุทธิ"
        :value="formatCurrency(store.remainingBalance)"
      >
        <template #icon>
          <Wallet class="h-5 w-5" />
        </template>
        <template #footer>
          <div class="space-y-1">
            <div class="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Salary − Savings − Expenses</span>
              <span
                v-if="balanceDeltaPercent !== null"
                class="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white"
              >
                {{ balanceDeltaPercent >= 0 ? '+' : '' }}{{ balanceDeltaPercent }}% MoM
              </span>
            </div>
            <LineChart
              v-if="store.liveHistory.length > 0"
              :series="balanceSparklineSeries"
              :height="46"
              sparkline
            />
            <p v-else class="pt-2 text-[11px] text-neutral-500">
              กรอกข้อมูลเพื่อดูแนวโน้ม
            </p>
          </div>
        </template>
      </StatCard>

      <!-- Card 2: Monthly Salary -->
      <StatCard
        label="เงินเดือน / รายรับ"
        :value="formatCurrency(store.salary)"
        :subtitle="`งวดเดือน ${store.currentMonth}`"
      >
        <template #icon>
          <Banknote class="h-5 w-5" />
        </template>
      </StatCard>

      <!-- Card 3: Cumulative Savings (รวมเดือนก่อนหน้า + เดือนนี้) -->
      <StatCard
        label="เงินเก็บสะสม"
        :value="formatCurrency(store.cumulativeSavings)"
        :subtitle="
          store.savings > 0
            ? `เดือนนี้ +${formatCurrency(store.savings)} (${store.savingsRate}%) · สะสมก่อนหน้า ${formatCurrency(store.previousSavings)}`
            : `สะสมจากเดือนก่อนหน้า ${formatCurrency(store.previousSavings)}`
        "
      >
        <template #icon>
          <PiggyBank class="h-5 w-5" />
        </template>
      </StatCard>

      <!-- Card 4: Total Expenses with Paid vs. Unpaid Pill Badges -->
      <StatCard
        label="รายจ่ายทั้งหมด"
        :value="formatCurrency(store.totalExpenses)"
      >
        <template #icon>
          <Receipt class="h-5 w-5" />
        </template>
        <template #footer>
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              class="inline-flex items-center rounded-full bg-[#0F0F0F] px-2.5 py-0.5 text-[11px] font-medium text-white dark:bg-white dark:text-[#0F0F0F]"
            >
              จ่ายแล้ว {{ store.paidCount }}
            </span>
            <span
              class="inline-flex items-center rounded-full border border-border-subtle bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
            >
              ค้างจ่าย {{ store.unpaidCount }}
            </span>
          </div>
        </template>
      </StatCard>
    </div>

    <!-- Row 2: Main Content Split (~70% Left / ~30% Right) -->
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div class="lg:col-span-8">
        <FinanceTrendChart />
      </div>
      <div class="lg:col-span-4">
        <TripSummaryCard />
      </div>
    </div>
  </section>
</template>
