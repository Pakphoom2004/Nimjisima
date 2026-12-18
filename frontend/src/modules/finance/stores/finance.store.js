import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { financeService } from '../services/finance.service'
import { getCurrentMonthYear } from '@/shared/utils/formatters'
import { useThemeStore } from '@/core/stores/theme.store'

export const useFinanceStore = defineStore('finance', () => {
  const currentMonth = ref(getCurrentMonthYear())
  const monthlyId = ref(null)
  const salary = ref(0)
  const savings = ref(0)
  const expenses = ref([])
  const history = ref([])
  const dataSourceLabel = ref('รอตั้งค่า Supabase (.env)')
  const isConnected = ref(false)
  const loading = ref(false)
  const initialized = ref(false)
  const error = ref(null)

  let budgetPersistTimer = null

  // --- Reactive Computed Metrics ---
  const totalExpenses = computed(() =>
    expenses.value.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  )

  const remainingBalance = computed(
    () => (Number(salary.value) || 0) - (Number(savings.value) || 0) - totalExpenses.value
  )

  const paidCount = computed(() => expenses.value.filter((item) => item.is_paid).length)
  const unpaidCount = computed(() => expenses.value.filter((item) => !item.is_paid).length)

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
   * Live history array that merges persisted historical months with the
   * current month's real-time computed salary, savings, expenses, and balance.
   */
  const liveHistory = computed(() => {
    const items = history.value.map((entry) => {
      if (entry.month_year !== currentMonth.value) return entry
      return {
        month_year: currentMonth.value,
        salary: Number(salary.value) || 0,
        savings: Number(savings.value) || 0,
        totalExpenses: totalExpenses.value,
        balance: remainingBalance.value,
      }
    })

    const hasCurrentEntry = items.some((entry) => entry.month_year === currentMonth.value)
    if (!hasCurrentEntry && (Number(salary.value) > 0 || Number(savings.value) > 0 || expenses.value.length > 0)) {
      items.push({
        month_year: currentMonth.value,
        salary: Number(salary.value) || 0,
        savings: Number(savings.value) || 0,
        totalExpenses: totalExpenses.value,
        balance: remainingBalance.value,
      })
    }

    return items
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

  function updateBudget({ nextSalary, nextSavings }) {
    if (nextSalary !== undefined) salary.value = Math.max(0, Number(nextSalary) || 0)
    if (nextSavings !== undefined) savings.value = Math.max(0, Number(nextSavings) || 0)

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
    }, 300)
  }

  async function addExpense(title, amount) {
    const cleanTitle = String(title || '').trim()
    const numericAmount = Number(amount)
    if (!cleanTitle || !Number.isFinite(numericAmount) || numericAmount <= 0) return false

    try {
      const created = await financeService.addExpense(currentMonth.value, monthlyId.value, {
        title: cleanTitle,
        amount: numericAmount,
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
      await financeService.toggleExpensePaid(currentMonth.value, expenseId, nextPaid)
    } catch (err) {
      target.is_paid = !nextPaid
      error.value = err.message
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
    salary,
    savings,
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
    paidAmount,
    unpaidAmount,
    savingsRate,
    liveHistory,
    loadMonth,
    updateBudget,
    addExpense,
    togglePaid,
    removeExpense,
  }
})
