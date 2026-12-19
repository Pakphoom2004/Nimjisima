import { computed } from 'vue'
import { useFinanceStore } from '../stores/finance.store'
import { formatCurrency } from '@/shared/utils/formatters'

/**
 * Composable providing formatted KPI readouts and 12-month yearly chart series
 * derived reactively from the finance store.
 */
export function useFinanceSummary() {
  const store = useFinanceStore()

  const summaryHeadline = computed(() => {
    if (!store.hasCurrentData) {
      return 'ยังไม่มีข้อมูลการเงินในเดือนนี้ · เริ่มกรอกรายรับหรือเพิ่มรายการเพื่อคำนวณแบบเรียลไทม์'
    }
    const remainingText = formatCurrency(store.remainingBalance)
    if (store.unpaidCount > 0) {
      return `งบคงเหลือเดือนนี้ ${remainingText} · มีรายการค้างจ่าย ${store.unpaidCount} รายการ (${formatCurrency(store.unpaidAmount)})`
    }
    return `งบคงเหลือเดือนนี้ ${remainingText} · ชำระค่าใช้จ่ายครบทุกรายการแล้ว`
  })

  const balanceSparklineSeries = computed(() => [
    {
      name: 'คงเหลือสุทธิ',
      data: store.liveHistory.map((item) => item.balance),
    },
  ])

  const hasYearlyChartData = computed(() =>
    store.yearlyChartData.some((month) => month.hasData)
  )

  const trendCategories = computed(() =>
    store.yearlyChartData.map((month) => month.label)
  )

  const trendSeries = computed(() => [
    {
      name: 'เงินคงเหลือสุทธิ',
      data: store.yearlyChartData.map((month) => month.balance),
    },
    {
      name: 'เงินเก็บสะสม',
      data: store.yearlyChartData.map((month) => month.cumulativeSavings),
    },
    {
      name: 'รายจ่ายทั้งหมด',
      data: store.yearlyChartData.map((month) => month.totalExpenses),
    },
  ])

  const balanceDeltaPercent = computed(() => {
    const hist = store.liveHistory
    if (hist.length < 2) return null
    const prev = hist[hist.length - 2].balance
    const curr = hist[hist.length - 1].balance
    if (!prev) return null
    return Math.round(((curr - prev) / Math.abs(prev)) * 100)
  })

  return {
    store,
    summaryHeadline,
    balanceSparklineSeries,
    hasYearlyChartData,
    trendCategories,
    trendSeries,
    balanceDeltaPercent,
  }
}
