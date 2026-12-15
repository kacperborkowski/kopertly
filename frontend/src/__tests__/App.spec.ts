import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import App from '@/App.vue'
import { routes } from '@/router'

async function mountAt(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  const wrapper = mount(App, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

describe('App', () => {
  it('shows all tabs', async () => {
    const { wrapper } = await mountAt('/budzet')

    const labels = wrapper.findAll('nav a').map((link) => link.text())
    expect(labels).toEqual(['Budżet', 'Wydatki', 'Ustawienia'])
  })

  it('redirects root to budget', async () => {
    const { router } = await mountAt('/')

    expect(router.currentRoute.value.name).toBe('budget')
  })

  it('redirects unknown paths to budget', async () => {
    const { router } = await mountAt('/cos-innego')

    expect(router.currentRoute.value.name).toBe('budget')
  })

  it('switches view after clicking a tab', async () => {
    const { wrapper, router } = await mountAt('/budzet')

    await wrapper.get('a[href="/wydatki"]').trigger('click')

    await vi.waitFor(() => expect(wrapper.get('main h1').text()).toBe('Wydatki'))
    expect(router.currentRoute.value.name).toBe('expenses')
    expect(wrapper.get('a[href="/wydatki"]').classes()).toContain('router-link-active')
  })
})
