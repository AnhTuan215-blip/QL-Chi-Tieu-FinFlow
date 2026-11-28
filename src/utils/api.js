const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // Non-JSON response (e.g., HTML error page or empty 405 body)
  }

  if (!res.ok) {
    const detail = data?.error || data?.message || (text ? text.replace(/<[^>]*>/g, ' ').trim().slice(0, 160) : '') || res.statusText
    throw new Error(detail ? `HTTP ${res.status}: ${detail}` : `HTTP ${res.status}: Request failed`)
  }

  if (data === null) {
    throw new Error(`HTTP ${res.status}: Máy chủ trả về dữ liệu không hợp lệ (không phải JSON)`)
  }
  return data
}

function buildQuery(params = {}) {
  const filtered = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  return new URLSearchParams(filtered).toString()
}

export const api = {
  // Health check
  getHealth: () => request('/health'),

  // Dashboard summary
  getSummary: (params = {}) => request(`/summary?${buildQuery(params)}`),

  // Transactions
  getTransactions: (params = {}) => request(`/transactions?${buildQuery(params)}`),
  createTransaction: (data) => request('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id, data) => request(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransaction: (id) => request(`/transactions/${id}`, { method: 'DELETE' }),

  // Budgets
  getBudgets: (params = {}) => request(`/budgets?${buildQuery(params)}`),
  createBudget: (data) => request('/budgets', { method: 'POST', body: JSON.stringify(data) }),
  updateBudget: (id, data) => request(`/budgets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBudget: (id) => request(`/budgets/${id}`, { method: 'DELETE' }),
  copyBudgets: (data) => request('/budgets/copy', { method: 'POST', body: JSON.stringify(data) }),
  coverBudgetOverspend: (data) => request('/budgets/cover', { method: 'POST', body: JSON.stringify(data) }),

  // Categories & Accounts
  getCategories: () => request('/categories'),
  getAccounts: () => request('/accounts'),

  // Reports
  getMonthlyTrend: (year) => request(`/reports/monthly?year=${year}`),
  getTopExpenses: (params = {}) => request(`/reports/top-expenses?${buildQuery(params)}`),
  getCategoryBreakdown: (params = {}) => request(`/reports/category-breakdown?${buildQuery(params)}`),
}
