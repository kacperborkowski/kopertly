import { request } from './client'
import type { Expense, ExpenseCreate, ExpenseFilters, ExpenseUpdate } from './types'

export const expensesApi = {
  list: (filters: ExpenseFilters = {}) =>
    request<Expense[]>('/expenses', { query: { ...filters } }),
  get: (id: number) => request<Expense>(`/expenses/${id}`),
  create: (data: ExpenseCreate) => request<Expense>('/expenses', { method: 'POST', json: data }),
  update: (id: number, data: ExpenseUpdate) =>
    request<Expense>(`/expenses/${id}`, { method: 'PATCH', json: data }),
  remove: (id: number) => request<void>(`/expenses/${id}`, { method: 'DELETE' }),
}
