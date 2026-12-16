import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import App from '@/App.vue'
import { ApiError, budgetsApi, categoriesApi, expensesApi } from '@/api'
import { routes } from '@/router'

vi.mock('@/api/categories')
vi.mock('@/api/expenses')
vi.mock('@/api/budgets')

beforeEach(() => {
  vi.mocked(categoriesApi.list).mockResolvedValue([])
  vi.mocked(expensesApi.list).mockResolvedValue([])
  vi.mocked(budgetsApi.get).mockRejectedValue(new ApiError(404, 'No budget'))
  vi.mocked(budgetsApi.summary).mockRejectedValue(new ApiError(404, 'No budget'))
})

async function mountAt(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  const wrapper = mount(App, { global: { plugins: [router, createPinia()] } })
  await flushPromises()
  return { wrapper, router }
}

describe('App', () => {
  it('shows all tabs', async () => {
    const { wrapper } = await mountAt('/budget')

    const labels = wrapper.findAll('nav a').map((link) => link.text())
    expect(labels).toEqual(['Budget', 'Expenses', 'Settings'])
  })

  it('redirects root to budget', async () => {
    const { router } = await mountAt('/')

    expect(router.currentRoute.value.name).toBe('budget')
  })

  it('redirects unknown paths to budget', async () => {
    const { router } = await mountAt('/unknown-page')

    expect(router.currentRoute.value.name).toBe('budget')
  })

  it('switches view after clicking a tab', async () => {
    const { wrapper, router } = await mountAt('/budget')

    await wrapper.get('a[href="/expenses"]').trigger('click')

    await vi.waitFor(() => expect(wrapper.get('main h1').text()).toBe('Expenses'))
    expect(router.currentRoute.value.name).toBe('expenses')
    expect(wrapper.get('a[href="/expenses"]').classes()).toContain('router-link-active')
  })
})
