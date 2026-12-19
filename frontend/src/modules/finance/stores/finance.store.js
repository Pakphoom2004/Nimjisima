import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { financeService } from '../services/finance.service'
import { getCurrentMonthYear } from '@/shared/utils/formatters'
import { useThemeStore } from '@/core/stores/theme.store'

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

export const useFinanceStore = defineStore('finance', () => {
  const currentMonth = ref(getCurrentMonthYear())
  const monthlyId = ref(null)
  const salary = ref(0)
  const savings = ref(0)
  const isSavingsConfirmed = ref(false)
  const expenses = ref([])
  const history = ref([])
  const dataSourceLabel = ref('รอตั้งค่า Supabase (.env)')
  const isConnected = ref(false)
  const loading = ref(false)
  const initialized = ref(false)
  const error = ref(null)

  let budgetPersistTimer = null

  // --- Reactive Computed Metrics ---
  const selectedYear = computed(() => Number(currentMonth.value.split('-')[0]) || new Date().getFullYear())

  const recommendedSavings = computed(() => Math.round((Number(salary.value) || 0) * 0.1))

  const totalExpenses = computed(() =>
    expenses.value.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  )

  const remainingBalance = computed(
    () => (Number(salary.value) || 0) - (Number(savings.value) || 0) - totalExpenses.value
  )

  const paidCount = computed(() => expenses.value.filter((item) => item.is_paid).length)
  const unpaidCount = computed(() => expenses.value.filter((item) => !item.is_paid).length)
  const recurringCount = computed(() => expenses.value.filter((item) => item.is_recurring).length)

  const paidAmount = computed(() =>
    expenses.value
      .filter((item) => item.is_paid)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  )

  const unpaidAmount = computed(() =>
    expenses.value
      .filter((item) => !item.is_paid)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  )

  const savingsRate = computed(() => {
    const sal = Number(salary.value) || 0
    if (sal <= 0) return 0
    return Math.round(((Number(savings.value) || 0) / sal) * 100)
  })

  const hasCurrentData = computed(
    () =>
      Number(salary.value) > 0 ||
      Number(savings.value) > 0 ||
      expenses.value.length > 0 ||
      history.value.length > 0
  )

  const filteredExpenses = computed(() => {
    const themeStore = useThemeStore()
    const query = themeStore.searchQuery.trim().toLowerCase()
    if (!query) return expenses.value
    return expenses.value.filter((item) => item.title.toLowerCase().includes(query))
  })

  /**
   * All persisted months merged with the current month's real-time computed state,
   * sorted chronologically so cumulative savings and yearly trends stay accurate.
   */
  const liveHistory = computed(() => {
    const map = new Map()

    for (const entry of history.value) {
      map.set(entry.month_year, {
        month_year: entry.month_year,
        salary: Number(entry.salary || 0),
        savings: Number(entry.savings || 0),
        totalExpenses: Number(entry.totalExpenses || 0),
        balance: Number(entry.balance || 0),
      })
    }

    const currentHasAnyData =
      Number(salary.value) > 0 || Number(savings.value) > 0 || expenses.value.length > 0

    if (currentHasAnyData || map.has(currentMonth.value)) {
      map.set(currentMonth.value, {
        month_year: currentMonth.value,
        salary: Number(salary.value) || 0,
        savings: Number(savings.value) || 0,
        totalExpenses: totalExpenses.value,
        balance: remainingBalance.value,
      })
    }

    return Array.from(map.values()).sort((a, b) => a.month_year.localeCompare(b.month_year))
  })

  /**
   * Sum of savings from all months strictly earlier than currentMonth.
   */
  const previousSavings = computed(() =>
    liveHistory.value
      .filter((entry) => entry.month_year < currentMonth.value)
      .reduce((sum, entry) => sum + (Number(entry.savings) || 0), 0)
  )

  /**
   * Total cumulative savings including all earlier months + current month's savings.
   */
  const cumulativeSavings = computed(
    () => previousSavings.value + (Number(savings.value) || 0)
  )

  /**
   * Fixed 12-month dataset (Jan–Dec) for selectedYear with running cumulative savings.
   */
  const yearlyChartData = computed(() => {
    const year = selectedYear.value
    const yearPrefix = `${year}-`

    const byMonth = new Map()
    let carryOverSavings = 0

    for (const entry of liveHistory.value) {
      if (entry.month_year < `${yearPrefix}01`) {
        carryOverSavings += Number(entry.savings) || 0
      } else if (entry.month_year.startsWith(yearPrefix)) {
        byMonth.set(entry.month_year, entry)
      }
    }

    let runningSavings = carryOverSavings

    return THAI_SHORT_MONTHS.map((label, index) => {
      const monthStr = String(index + 1).padStart(2, '0')
      const key = `${year}-${monthStr}`
      const entry = byMonth.get(key)

      if (entry) {
        runningSavings += Number(entry.savings) || 0
        return {
          month_year: key,
          label,
          hasData: true,
          balance: entry.balance,
          monthlySavings: entry.savings,
          cumulativeSavings: runningSavings,
          totalExpenses: entry.totalExpenses,
        }
      }

      return {
        month_year: key,
        label,
        hasData: false,
        balance: null,
        monthlySavings: null,
        cumulativeSavings: null,
        totalExpenses: null,
      }
    })
  })

  // --- Actions ---
  async function loadMonth(monthYear = currentMonth.value) {
    loading.value = true
    error.value = null
    currentMonth.value = monthYear

    try {
      const payload = await financeService.loadDashboardData(monthYear)
      monthlyId.value = payload.monthly.id
      salary.value = payload.monthly.salary
      savings.value = payload.monthly.savings
      isSavingsConfirmed.value = payload.monthly.savings > 0
      expenses.value = payload.expenses
      history.value = payload.history
      dataSourceLabel.value = payload.provider
      isConnected.value = Boolean(payload.connected)
      initialized.value = true
    } catch (err) {
      error.value = err.message || 'ไม่สามารถโหลดข้อมูลการเงินได้'
    } finally {
      loading.value = false
    }
  }

  function persistBudgetDebounced() {
    clearTimeout(budgetPersistTimer)
    budgetPersistTimer = setTimeout(async () => {
      try {
        const saved = await financeService.saveMonthlyBudget(currentMonth.value, {
          salary: salary.value,
          savings: savings.value,
        })
        if (saved?.id) monthlyId.value = saved.id
      } catch (err) {
        error.value = err.message
      }
    }, 250)
  }

  function updateSalary(nextSalary) {
    salary.value = Math.max(0, Number(nextSalary) || 0)
    persistBudgetDebounced()
  }

  async function confirmSavings(amount) {
    const cleanAmount = Math.max(0, Math.round(Number(amount) || 0))
    savings.value = cleanAmount
    isSavingsConfirmed.value = cleanAmount > 0

    try {
      const saved = await financeService.saveMonthlyBudget(currentMonth.value, {
        salary: salary.value,
        savings: savings.value,
      })
      if (saved?.id) monthlyId.value = saved.id
    } catch (err) {
      error.value = err.message
    }
  }

  async function addExpense(title, amount, isRecurring = false) {
    const cleanTitle = String(title || '').trim()
    const numericAmount = Number(amount)
    if (!cleanTitle || !Number.isFinite(numericAmount) || numericAmount <= 0) return false

    try {
      const created = await financeService.addExpense(currentMonth.value, monthlyId.value, {
        title: cleanTitle,
        amount: numericAmount,
        isRecurring,
        salary: salary.value,
        savings: savings.value,
      })
      if (created?.monthly_id) monthlyId.value = created.monthly_id
      expenses.value = [created, ...expenses.value]
      return true
    } catch (err) {
      error.value = err.message
      return false
    }
  }

  async function togglePaid(expenseId) {
    const target = expenses.value.find((item) => item.id === expenseId)
    if (!target) return

    const nextPaid = !target.is_paid
    target.is_paid = nextPaid

    try {
      await financeService.updateExpense(currentMonth.value, expenseId, { is_paid: nextPaid })
    } catch (err) {
      target.is_paid = !nextPaid
      error.value = err.message
    }
  }

  async function toggleRecurring(expenseId) {
    const target = expenses.value.find((item) => item.id === expenseId)
    if (!target) return

    const nextRecurring = !target.is_recurring
    target.is_recurring = nextRecurring

    try {
      await financeService.updateExpense(currentMonth.value, expenseId, {
        is_recurring: nextRecurring,
      })
    } catch (err) {
      target.is_recurring = !nextRecurring
      error.value = err.message
    }
  }

  async function updateExpenseAmount(expenseId, nextAmount) {
    const target = expenses.value.find((item) => item.id === expenseId)
    const numericAmount = Number(nextAmount)
    if (!target || !Number.isFinite(numericAmount) || numericAmount <= 0) return false

    const prevAmount = target.amount
    target.amount = numericAmount

    try {
      await financeService.updateExpense(currentMonth.value, expenseId, {
        amount: numericAmount,
      })
      return true
    } catch (err) {
      target.amount = prevAmount
      error.value = err.message
      return false
    }
  }

  async function removeExpense(expenseId) {
    const previous = [...expenses.value]
    expenses.value = expenses.value.filter((item) => item.id !== expenseId)

    try {
      await financeService.deleteExpense(currentMonth.value, expenseId)
    } catch (err) {
      expenses.value = previous
      error.value = err.message
    }
  }

  return {
    currentMonth,
    selectedYear,
    salary,
    savings,
    previousSavings,
    cumulativeSavings,
    isSavingsConfirmed,
    recommendedSavings,
    expenses,
    filteredExpenses,
    dataSourceLabel,
    isConnected,
    loading,
    initialized,
    error,
    hasCurrentData,
    totalExpenses,
    remainingBalance,
    paidCount,
    unpaidCount,
    recurringCount,
    paidAmount,
    unpaidAmount,
    savingsRate,
    liveHistory,
    yearlyChartData,
    loadMonth,
    updateSalary,
    confirmSavings,
    addExpense,
    togglePaid,
    toggleRecurring,
    updateExpenseAmount,
    removeExpense,
  }
})
