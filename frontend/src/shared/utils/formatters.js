/**
 * Shared formatting helpers for Thai Baht currency, dates, and compact figures.
 */

export function formatCurrency(amount, { showSymbol = true } = {}) {
  const numeric = Number.isFinite(Number(amount)) ? Number(amount) : 0
  const formatted = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(numeric))

  return showSymbol ? `฿${formatted}` : formatted
}

export function formatCompactCurrency(amount) {
  const numeric = Number.isFinite(Number(amount)) ? Number(amount) : 0
  if (Math.abs(numeric) >= 1_000_000) {
    return `฿${(numeric / 1_000_000).toFixed(1)}M`
  }
  if (Math.abs(numeric) >= 1_000) {
    return `฿${(numeric / 1_000).toFixed(0)}k`
  }
  return `฿${Math.round(numeric)}`
}

export function formatThaiDate(date = new Date()) {
  return new Intl.DateTimeFormat('th-TH', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatMonthLabel(monthYear) {
  const [year, month] = monthYear.split('-').map(Number)
  if (!year || !month) return monthYear
  const date = new Date(year, month - 1, 1)
  return new Intl.DateTimeFormat('th-TH', {
    month: 'short',
    year: '2-digit',
  }).format(date)
}

export function getCurrentMonthYear(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}
