import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { expensesApi, type Expense, type ExpenseCreate, type ExpenseUpdate } from '@/api'
import { currentMonth } from '@/utils/dates'
import { toCents } from '@/utils/money'

export const useExpensesStore = defineStore('expenses', () => {
  const items = ref<Expense[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const month = ref(currentMonth())
  const categoryId = ref<number | null>(null)

  const totalCents = computed(() =>
    items.value.reduce((sum, expense) => sum + toCents(expense.amount), 0),
  )

  let latestRequest = 0

  async function load() {
    const request = ++latestRequest
    loading.value = true
    error.value = null
    try {
      const expenses = await expensesApi.list({
        month: month.value,
        category_id: categoryId.value ?? undefined,
      })
      if (request === latestRequest) items.value = expenses
    } catch (err) {
      if (request === latestRequest) {
        error.value = err instanceof Error ? err.message : String(err)
      }
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  async function create(data: ExpenseCreate) {
    const expense = await expensesApi.create(data)
    await load()
    return expense
  }

  async function update(id: number, data: ExpenseUpdate) {
    const expense = await expensesApi.update(id, data)
    await load()
    return expense
  }

  async function remove(id: number) {
    await expensesApi.remove(id)
    items.value = items.value.filter((expense) => expense.id !== id)
  }

  return { items, loading, error, month, categoryId, totalCents, load, create, update, remove }
})
