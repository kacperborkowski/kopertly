import { defineStore } from 'pinia'
import { ref } from 'vue'

import { ApiError, budgetsApi, type Budget, type BudgetSummary, type BudgetUpsert } from '@/api'
import { currentMonth } from '@/utils/dates'

export const useBudgetsStore = defineStore('budgets', () => {
  const month = ref(currentMonth())
  const budget = ref<Budget | null>(null)
  const summary = ref<BudgetSummary | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  let latestRequest = 0
  let latestSummaryRequest = 0

  async function loadSummary() {
    const request = ++latestSummaryRequest
    try {
      const result = await budgetsApi.summary(month.value)
      if (request === latestSummaryRequest) summary.value = result
    } catch {
      if (request === latestSummaryRequest) summary.value = null
    }
  }

  async function load() {
    void loadSummary()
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
    await loadSummary()
  }

  async function copyPrevious() {
    budget.value = await budgetsApi.copyPrevious(month.value)
    await loadSummary()
  }

  async function remove() {
    await budgetsApi.remove(month.value)
    budget.value = null
    await loadSummary()
  }

  return { month, budget, summary, loading, error, load, save, copyPrevious, remove }
})
