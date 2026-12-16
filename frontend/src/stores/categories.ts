import { defineStore } from 'pinia'
import { ref } from 'vue'

import { categoriesApi, type Category, type CategoryCreate, type CategoryUpdate } from '@/api'

function sortByName(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.name.localeCompare(b.name))
}

export const useCategoriesStore = defineStore('categories', () => {
  const items = ref<Category[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      items.value = sortByName(await categoriesApi.list())
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
    } finally {
      loading.value = false
    }
  }

  async function create(data: CategoryCreate) {
    const category = await categoriesApi.create(data)
    items.value = sortByName([...items.value, category])
    return category
  }

  async function update(id: number, data: CategoryUpdate) {
    const category = await categoriesApi.update(id, data)
    items.value = sortByName(items.value.map((item) => (item.id === id ? category : item)))
    return category
  }

  async function remove(id: number, moveTo?: number) {
    await categoriesApi.remove(id, moveTo)
    items.value = items.value.filter((item) => item.id !== id)
  }

  return { items, loading, error, load, create, update, remove }
})
