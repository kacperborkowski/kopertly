import { request } from './client'
import type { Budget, BudgetSummary, BudgetUpsert, Month } from './types'

export const budgetsApi = {
  get: (month: Month) => request<Budget>(`/budgets/${month}`),
  summary: (month: Month) => request<BudgetSummary>(`/budgets/${month}/summary`),
  save: (month: Month, data: BudgetUpsert) =>
    request<Budget>(`/budgets/${month}`, { method: 'PUT', json: data }),
  copyPrevious: (month: Month) =>
    request<Budget>(`/budgets/${month}/copy-previous`, { method: 'POST' }),
  remove: (month: Month) => request<void>(`/budgets/${month}`, { method: 'DELETE' }),
}
