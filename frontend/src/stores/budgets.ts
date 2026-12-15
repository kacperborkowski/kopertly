import { defineStore } from 'pinia'
import { ref } from 'vue'

import { ApiError, budgetsApi, type Budget, type BudgetUpsert } from '@/api'
import { currentMonth } from '@/utils/dates'

export const useBudgetsStore = defineStore('budgets', () => {
  const month = ref(currentMonth())
  const budget = ref<Budget | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  let latestRequest = 0

  async function load() {
    const request = ++latestRequest
    loading.value = true
    error.value = null
    try {
      const result = await budgetsApi.get(month.value)
      if (request === latestRequest) budget.value = result
    } catch (err) {
      if (request !== latestRequest) return
      budget.value = null
      if (!(err instanceof ApiError && err.status === 404)) {
        error.value = err instanceof Error ? err.message : String(err)
      }
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  async function save(data: BudgetUpsert) {
    budget.value = await budgetsApi.save(month.value, data)
  }

  async function copyPrevious() {
    budget.value = await budgetsApi.copyPrevious(month.value)
  }

  async function remove() {
    await budgetsApi.remove(month.value)
    budget.value = null
  }

  return { month, budget, loading, error, load, save, copyPrevious, remove }
})
