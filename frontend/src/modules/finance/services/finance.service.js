import { supabase, isSupabaseConfigured } from '@/core/lib/supabase'
import { apiClient } from '@/core/lib/apiClient'
import { getCurrentMonthYear } from '@/shared/utils/formatters'

const DATA_PROVIDER = import.meta.env.VITE_DATA_PROVIDER || 'supabase'

/**
 * Clean, empty-by-default in-memory session store used only when Supabase is not
 * configured/signed in yet (zero mock seed data). Allows switching between months
 * during a session so starred recurring expenses automatically carry over to future months.
 */
const sessionMonths = new Map()

async function getAuthenticatedUserId() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

function normalizeTitle(title) {
  return String(title || '').trim().toLowerCase()
}

function collectRecurringFromEarlierMonths(monthsList, targetMonth) {
  const earlier = monthsList
    .filter((m) => m.month_year < targetMonth)
    .sort((a, b) => a.month_year.localeCompare(b.month_year))

  const recurringByTitle = new Map()
  for (const month of earlier) {
    for (const exp of month.expenses || []) {
      const key = normalizeTitle(exp.title)
      if (!key) continue
      if (exp.is_recurring) {
        recurringByTitle.set(key, {
          title: exp.title,
          amount: Number(exp.amount || 0),
        })
      } else {
        // If the user explicitly unstarred it in a later month, stop carrying it forward
        recurringByTitle.delete(key)
      }
    }
  }
  return Array.from(recurringByTitle.values())
}

function ensureSessionMonth(monthYear) {
  if (!sessionMonths.has(monthYear)) {
    sessionMonths.set(monthYear, {
      id: null,
      month_year: monthYear,
      salary: 0,
      savings: 0,
      expenses: [],
      dismissedRecurring: new Set(),
    })
  }
  return sessionMonths.get(monthYear)
}

function syncSessionRecurringForMonth(monthYear) {
  const target = ensureSessionMonth(monthYear)
  const recurringTemplates = collectRecurringFromEarlierMonths(
    Array.from(sessionMonths.values()),
    monthYear
  )

  const existingTitles = new Set(target.expenses.map((e) => normalizeTitle(e.title)))

  for (const tpl of recurringTemplates) {
    const key = normalizeTitle(tpl.title)
    if (existingTitles.has(key) || target.dismissedRecurring.has(key)) continue

    target.expenses.push({
      id: `rec-${monthYear}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: tpl.title,
      amount: tpl.amount,
      is_paid: false,
      is_recurring: true,
      created_at: new Date().toISOString(),
      monthly_id: null,
    })
    existingTitles.add(key)
  }

  return target
}

function buildSessionHistory() {
  return Array.from(sessionMonths.values())
    .filter(
      (entry) =>
        Number(entry.salary) > 0 ||
        Number(entry.savings) > 0 ||
        (entry.expenses && entry.expenses.length > 0)
    )
    .sort((a, b) => a.month_year.localeCompare(b.month_year))
    .map((entry) => {
      const totalExpenses = entry.expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0)
      const salary = Number(entry.salary || 0)
      const savings = Number(entry.savings || 0)
      return {
        month_year: entry.month_year,
        salary,
        savings,
        totalExpenses,
        balance: salary - savings - totalExpenses,
      }
    })
}

/**
 * Finance Service Layer
 * Connects directly to Supabase (or FastAPI when VITE_DATA_PROVIDER=api).
 * Starts cleanly with empty data (no pre-seeded mock records) and carries over
 * starred recurring expenses automatically into future months.
 */
export const financeService = {
  async getActiveProvider() {
    if (DATA_PROVIDER === 'api') return 'api'
    if (!isSupabaseConfigured || !supabase) return 'unconfigured'
    const userId = await getAuthenticatedUserId()
    return userId ? 'supabase' : 'unauthenticated'
  },

  async loadDashboardData(monthYear = getCurrentMonthYear()) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      const data = await apiClient.get(`/finance/monthly/${monthYear}`)
      return {
        provider: 'FastAPI',
        connected: true,
        monthly: {
          id: data.id || null,
          month_year: data.month_year || monthYear,
          salary: Number(data.salary || 0),
          savings: Number(data.savings || 0),
        },
        expenses: (data.expenses || []).map((e) => ({
          ...e,
          amount: Number(e.amount || 0),
          is_recurring: Boolean(e.is_recurring),
        })),
        history: data.history || [],
      }
    }

    if (provider === 'unconfigured' || provider === 'unauthenticated') {
      const label =
        provider === 'unconfigured' ? 'รอตั้งค่า Supabase (.env)' : 'รอเข้าสู่ระบบ Supabase'
      const current = syncSessionRecurringForMonth(monthYear)
      return {
        provider: label,
        connected: false,
        monthly: {
          id: current.id,
          month_year: current.month_year,
          salary: Number(current.salary || 0),
          savings: Number(current.savings || 0),
        },
        expenses: current.expenses.map((e) => ({ ...e })),
        history: buildSessionHistory(),
      }
    }

    const userId = await getAuthenticatedUserId()
    const { data: monthlyRows, error: monthlyErr } = await supabase
      .from('finance_monthly')
      .select(
        'id, month_year, salary, savings, finance_expenses(id, monthly_id, title, amount, is_paid, is_recurring, created_at)'
      )
      .eq('user_id', userId)
      .order('month_year', { ascending: true })

    if (monthlyErr) throw monthlyErr

    const normalizedRows = (monthlyRows || []).map((row) => ({
      ...row,
      expenses: (row.finance_expenses || []).map((e) => ({
        ...e,
        amount: Number(e.amount || 0),
        is_recurring: Boolean(e.is_recurring),
      })),
    }))

    let current = normalizedRows.find((row) => row.month_year === monthYear)

    // Auto-carry starred recurring expenses from earlier months into a new empty month
    const recurringTemplates = collectRecurringFromEarlierMonths(normalizedRows, monthYear)
    if (!current && recurringTemplates.length > 0) {
      const savedMonthly = await this.saveMonthlyBudget(monthYear, { salary: 0, savings: 0 })
      const inserts = recurringTemplates.map((tpl) => ({
        monthly_id: savedMonthly.id,
        user_id: userId,
        title: tpl.title,
        amount: tpl.amount,
        is_paid: false,
        is_recurring: true,
      }))

      const { data: insertedExpenses, error: insertExpErr } = await supabase
        .from('finance_expenses')
        .insert(inserts)
        .select('id, monthly_id, title, amount, is_paid, is_recurring, created_at')

      if (insertExpErr) throw insertExpErr

      current = {
        ...savedMonthly,
        expenses: (insertedExpenses || []).map((e) => ({
          ...e,
          amount: Number(e.amount || 0),
          is_recurring: Boolean(e.is_recurring),
        })),
      }
      normalizedRows.push(current)
      normalizedRows.sort((a, b) => a.month_year.localeCompare(b.month_year))
    }

    const history = normalizedRows.map((row) => {
      const totalExpenses = (row.expenses || []).reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      )
      const salary = Number(row.salary || 0)
      const savings = Number(row.savings || 0)
      return {
        month_year: row.month_year,
        salary,
        savings,
        totalExpenses,
        balance: salary - savings - totalExpenses,
      }
    })

    return {
      provider: 'Supabase',
      connected: true,
      monthly: {
        id: current?.id || null,
        month_year: monthYear,
        salary: Number(current?.salary || 0),
        savings: Number(current?.savings || 0),
      },
      expenses: current?.expenses || [],
      history,
    }
  },

  async saveMonthlyBudget(monthYear, { salary, savings }) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      return apiClient.put(`/finance/monthly/${monthYear}`, { salary, savings })
    }

    if (provider !== 'supabase') {
      const target = ensureSessionMonth(monthYear)
      target.salary = Number(salary) || 0
      target.savings = Number(savings) || 0
      return { id: null, month_year: monthYear, salary: target.salary, savings: target.savings }
    }

    const userId = await getAuthenticatedUserId()
    const { data, error } = await supabase
      .from('finance_monthly')
      .upsert(
        { user_id: userId, month_year: monthYear, salary, savings },
        { onConflict: 'user_id,month_year' }
      )
      .select('id, month_year, salary, savings')
      .single()

    if (error) throw error
    return data
  },

  async addExpense(
    monthYear,
    monthlyId,
    { title, amount, isRecurring = false, salary = 0, savings = 0 }
  ) {
    const provider = await this.getActiveProvider()
    const cleanTitle = title.trim()
    const numericAmount = Number(amount) || 0

    if (provider === 'api') {
      return apiClient.post(`/finance/monthly/${monthYear}/expenses`, {
        title: cleanTitle,
        amount: numericAmount,
        is_recurring: isRecurring,
      })
    }

    if (provider !== 'supabase') {
      const target = ensureSessionMonth(monthYear)
      target.dismissedRecurring.delete(normalizeTitle(cleanTitle))
      const created = {
        id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        amount: numericAmount,
        is_paid: false,
        is_recurring: Boolean(isRecurring),
        created_at: new Date().toISOString(),
        monthly_id: null,
      }
      target.expenses.unshift(created)
      return { ...created }
    }

    const userId = await getAuthenticatedUserId()
    let resolvedMonthlyId = monthlyId

    if (!resolvedMonthlyId) {
      const savedMonthly = await this.saveMonthlyBudget(monthYear, { salary, savings })
      resolvedMonthlyId = savedMonthly.id
    }

    const { data, error } = await supabase
      .from('finance_expenses')
      .insert({
        monthly_id: resolvedMonthlyId,
        user_id: userId,
        title: cleanTitle,
        amount: numericAmount,
        is_paid: false,
        is_recurring: Boolean(isRecurring),
      })
      .select('id, monthly_id, title, amount, is_paid, is_recurring, created_at')
      .single()

    if (error) throw error
    return { ...data, amount: Number(data.amount), is_recurring: Boolean(data.is_recurring) }
  },

  async updateExpense(monthYear, expenseId, patch) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      return apiClient.patch(`/finance/expenses/${expenseId}`, patch)
    }

    if (provider !== 'supabase') {
      const target = ensureSessionMonth(monthYear)
      const found = target.expenses.find((item) => item.id === expenseId)
      if (found) Object.assign(found, patch)
      return { id: expenseId, ...patch }
    }

    const { error } = await supabase
      .from('finance_expenses')
      .update(patch)
      .eq('id', expenseId)

    if (error) throw error
    return { id: expenseId, ...patch }
  },

  async deleteExpense(monthYear, expenseId) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      return apiClient.delete(`/finance/expenses/${expenseId}`)
    }

    if (provider !== 'supabase') {
      const target = ensureSessionMonth(monthYear)
      const removing = target.expenses.find((item) => item.id === expenseId)
      if (removing?.is_recurring) {
        target.dismissedRecurring.add(normalizeTitle(removing.title))
      }
      target.expenses = target.expenses.filter((item) => item.id !== expenseId)
      return true
    }

    const { error } = await supabase
      .from('finance_expenses')
      .delete()
      .eq('id', expenseId)

    if (error) throw error
    return true
  },
}
