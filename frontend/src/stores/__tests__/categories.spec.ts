import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { categoriesApi } from '@/api'
import { useCategoriesStore } from '@/stores/categories'

vi.mock('@/api/categories')

const api = vi.mocked(categoriesApi)
const food = { id: 1, name: 'Food', color: '#4caf50' }
const home = { id: 2, name: 'Home', color: '#9e9e9e' }

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
})

describe('categories store', () => {
  it('loads categories sorted by name', async () => {
    api.list.mockResolvedValue([home, food])
    const store = useCategoriesStore()

    await store.load()

    expect(store.items.map((c) => c.name)).toEqual(['Food', 'Home'])
    expect(store.error).toBeNull()
  })

  it('keeps the error message when loading fails', async () => {
    api.list.mockRejectedValue(new Error('Cannot reach the server'))
    const store = useCategoriesStore()

    await store.load()

    expect(store.error).toBe('Cannot reach the server')
    expect(store.loading).toBe(false)
  })

  it('inserts a created category in name order', async () => {
    api.list.mockResolvedValue([home])
    api.create.mockResolvedValue(food)
    const store = useCategoriesStore()
    await store.load()

    await store.create({ name: 'Food' })

    expect(store.items.map((c) => c.name)).toEqual(['Food', 'Home'])
  })

  it('replaces an updated category', async () => {
    api.list.mockResolvedValue([food, home])
    api.update.mockResolvedValue({ ...food, name: 'Zoo' })
    const store = useCategoriesStore()
    await store.load()

    await store.update(1, { name: 'Zoo' })

    expect(store.items.map((c) => c.name)).toEqual(['Home', 'Zoo'])
  })

  it('removes a category and passes move target', async () => {
    api.list.mockResolvedValue([food, home])
    api.remove.mockResolvedValue(undefined)
    const store = useCategoriesStore()
    await store.load()

    await store.remove(1, 2)

    expect(api.remove).toHaveBeenCalledWith(1, 2)
    expect(store.items).toEqual([home])
  })
})
