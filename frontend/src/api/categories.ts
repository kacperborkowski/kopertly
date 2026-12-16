import { request } from './client'
import type { Category, CategoryCreate, CategoryUpdate } from './types'

export const categoriesApi = {
  list: () => request<Category[]>('/categories'),
  get: (id: number) => request<Category>(`/categories/${id}`),
  create: (data: CategoryCreate) =>
    request<Category>('/categories', { method: 'POST', json: data }),
  update: (id: number, data: CategoryUpdate) =>
    request<Category>(`/categories/${id}`, { method: 'PATCH', json: data }),
  remove: (id: number, moveTo?: number) =>
    request<void>(`/categories/${id}`, { method: 'DELETE', query: { move_to: moveTo } }),
}
