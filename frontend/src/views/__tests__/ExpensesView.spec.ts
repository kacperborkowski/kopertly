import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { categoriesApi, expensesApi, type Expense } from '@/api'
import { useExpensesStore } from '@/stores/expenses'
import ExpensesView from '@/views/ExpensesView.vue'

vi.mock('@/api/categories')
vi.mock('@/api/expenses')

const categories = vi.mocked(categoriesApi)
const plain = (text: string) => text.replace(/\s/g, ' ')
const expenses = vi.mocked(expensesApi)

const food = { id: 1, name: 'Food', color: '#4caf50' }
const fuel = { id: 2, name: 'Fuel', color: '#2196f3' }

function expense(overrides: Partial<Expense>): Expense {
  return {
    id: 1,
    amount: '10.00',
    spent_on: '2026-12-15',
    category_id: 1,
    shop: null,
    description: null,
    ...overrides,
  }
}

async function render() {
  const store = useExpensesStore()
  store.month = '2026-12'
  const wrapper = mount(ExpensesView)
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  categories.list.mockResolvedValue([food, fuel])
  expenses.list.mockResolvedValue([
    expense({ id: 2, amount: '45.20', shop: 'Lidl', description: 'Weekly shopping' }),
    expense({ id: 1, amount: '200.00', spent_on: '2026-12-02', category_id: 2 }),
  ])
})

describe('ExpensesView', () => {
  it('loads expenses for the selected month', async () => {
    await render()

    expect(expenses.list).toHaveBeenCalledWith({ month: '2026-12', category_id: undefined })
  })

  it('shows expenses with category and total', async () => {
    const wrapper = await render()

    const rows = wrapper.findAll('.expense-row')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('Lidl')
    expect(rows[0]!.text()).toContain('Food · Weekly shopping')
    expect(plain(rows[0]!.text())).toContain('45,20 zł')
    expect(rows[1]!.find('.title').text()).toBe('Fuel')
    expect(plain(wrapper.get('[data-testid="total"]').text())).toBe('245,20 zł')
  })

  it('reloads after changing month', async () => {
    const wrapper = await render()

    await wrapper.get('button[aria-label="Previous month"]').trigger('click')
    await flushPromises()

    expect(expenses.list).toHaveBeenLastCalledWith({ month: '2026-11', category_id: undefined })
  })

  it('filters by category', async () => {
    const wrapper = await render()

    await wrapper.get('select[aria-label="Category"]').setValue(2)
    await flushPromises()

    expect(expenses.list).toHaveBeenLastCalledWith({ month: '2026-12', category_id: 2 })
  })

  it('shows empty state', async () => {
    expenses.list.mockResolvedValue([])

    const wrapper = await render()

    expect(wrapper.text()).toContain('No expenses in December 2026.')
    expect(plain(wrapper.get('[data-testid="total"]').text())).toBe('0,00 zł')
  })

  it('shows an error with retry', async () => {
    expenses.list.mockRejectedValueOnce(new Error('Cannot reach the server'))

    const wrapper = await render()
    expect(wrapper.text()).toContain('Cannot reach the server')

    await wrapper.get('.field-error button').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.expense-row')).toHaveLength(2)
  })
})
