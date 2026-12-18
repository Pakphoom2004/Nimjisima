import { supabase, isSupabaseConfigured } from '@/core/lib/supabase'
import { apiClient } from '@/core/lib/apiClient'
import { getCurrentMonthYear } from '@/shared/utils/formatters'

const DATA_PROVIDER = import.meta.env.VITE_DATA_PROVIDER || 'supabase'

async function getAuthenticatedUserId() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user?.id || null
}

function createEmptyMonthPayload(monthYear, providerLabel, connected = false) {
  return {
    provider: providerLabel,
    connected,
    monthly: {
      id: null,
      month_year: monthYear,
      salary: 0,
      savings: 0,
    },
    expenses: [],
    history: [],
  }
}

/**
 * Finance Service Layer
 * Connects directly to Supabase (or FastAPI when VITE_DATA_PROVIDER=api).
 * Starts cleanly with empty data (no pre-seeded mock records) when not connected or when no rows exist yet.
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
        })),
        history: data.history || [],
      }
    }

    if (provider === 'unconfigured') {
      return createEmptyMonthPayload(monthYear, 'รอตั้งค่า Supabase (.env)', false)
    }

    if (provider === 'unauthenticated') {
      return createEmptyMonthPayload(monthYear, 'รอเข้าสู่ระบบ Supabase', false)
    }

    const userId = await getAuthenticatedUserId()
    const { data: monthlyRows, error: monthlyErr } = await supabase
      .from('finance_monthly')
      .select('id, month_year, salary, savings, finance_expenses(id, title, amount, is_paid, created_at)')
      .eq('user_id', userId)
      .order('month_year', { ascending: true })
      .limit(6)

    if (monthlyErr) throw monthlyErr

    const current = (monthlyRows || []).find((row) => row.month_year === monthYear)

    const history = (monthlyRows || []).map((row) => {
      const totalExpenses = (row.finance_expenses || []).reduce(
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
      expenses: (current?.finance_expenses || []).map((e) => ({
        ...e,
        amount: Number(e.amount || 0),
      })),
      history,
    }
  },

  async saveMonthlyBudget(monthYear, { salary, savings }) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      return apiClient.put(`/finance/monthly/${monthYear}`, { salary, savings })
    }

    if (provider !== 'supabase') {
      return { id: null, month_year: monthYear, salary, savings }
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

  async addExpense(monthYear, monthlyId, { title, amount, salary = 0, savings = 0 }) {
    const provider = await this.getActiveProvider()
    const cleanTitle = title.trim()
    const numericAmount = Number(amount) || 0

    if (provider === 'api') {
      return apiClient.post(`/finance/monthly/${monthYear}/expenses`, {
        title: cleanTitle,
        amount: numericAmount,
      })
    }

    if (provider !== 'supabase') {
      return {
        id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        amount: numericAmount,
        is_paid: false,
        created_at: new Date().toISOString(),
        monthly_id: null,
      }
    }

    const userId = await getAuthenticatedUserId()
    let resolvedMonthlyId = monthlyId

    // Ensure parent finance_monthly row exists before inserting expense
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
      })
      .select('id, monthly_id, title, amount, is_paid, created_at')
      .single()

    if (error) throw error
    return { ...data, amount: Number(data.amount) }
  },

  async toggleExpensePaid(monthYear, expenseId, isPaid) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      return apiClient.patch(`/finance/expenses/${expenseId}`, { is_paid: isPaid })
    }

    if (provider !== 'supabase') {
      return { id: expenseId, is_paid: isPaid }
    }

    const { error } = await supabase
      .from('finance_expenses')
      .update({ is_paid: isPaid })
      .eq('id', expenseId)

    if (error) throw error
    return { id: expenseId, is_paid: isPaid }
  },

  async deleteExpense(monthYear, expenseId) {
    const provider = await this.getActiveProvider()

    if (provider === 'api') {
      return apiClient.delete(`/finance/expenses/${expenseId}`)
    }

    if (provider !== 'supabase') {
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
