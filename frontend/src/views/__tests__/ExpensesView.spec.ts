import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, categoriesApi, expensesApi, type Expense } from '@/api'
import { useExpensesStore } from '@/stores/expenses'
import ExpensesView from '@/views/ExpensesView.vue'

vi.mock('@/api/categories')
vi.mock('@/api/expenses')
vi.mock('vue-chartjs', () => ({ Doughnut: { template: '<canvas />' } }))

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
  const wrapper = mount(ExpensesView, { global: { stubs: { RouterLink: true } } })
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

  it('adds an expense and reloads the list', async () => {
    expenses.create.mockResolvedValue(expense({ id: 3 }))
    const wrapper = await render()

    await wrapper.get('.filters .btn-primary').trigger('click')
    const form = wrapper.get('form')
    await form.get('input[name="amount"]').setValue('12,50')
    await form.get('input[name="spent_on"]').setValue('2026-12-10')
    await form.get('select[name="category_id"]').setValue(2)
    await form.get('input[name="shop"]').setValue('  Orlen ')
    await form.trigger('submit')
    await flushPromises()

    expect(expenses.create).toHaveBeenCalledWith({
      amount: '12.50',
      spent_on: '2026-12-10',
      category_id: 2,
      shop: 'Orlen',
      description: null,
    })
    expect(expenses.list).toHaveBeenCalledTimes(2)
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('preselects the filtered category in the form', async () => {
    const wrapper = await render()

    await wrapper.get('select[aria-label="Category"]').setValue(2)
    await wrapper.get('.filters .btn-primary').trigger('click')

    const select = wrapper.get<HTMLSelectElement>('select[name="category_id"]')
    expect(select.element.value).toBe('2')
  })

  it('validates the form before calling the API', async () => {
    const wrapper = await render()

    await wrapper.get('.filters .btn-primary').trigger('click')
    await wrapper.get('input[name="amount"]').setValue('0')
    await wrapper.get('form').trigger('submit')

    expect(expenses.create).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Enter an amount greater than 0')
    expect(wrapper.text()).toContain('Pick a category')
  })

  it('shows API field errors', async () => {
    expenses.create.mockRejectedValue(
      new ApiError(422, 'Please correct the highlighted fields', [
        { field: 'shop', message: 'String should have at most 100 characters' },
      ]),
    )
    const wrapper = await render()

    await wrapper.get('.filters .btn-primary').trigger('click')
    await wrapper.get('input[name="amount"]').setValue('5')
    await wrapper.get('select[name="category_id"]').setValue(1)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('input[name="shop"]').attributes('aria-invalid')).toBe('true')
    expect(wrapper.text()).toContain('String should have at most 100 characters')
  })

  it('points to settings when there are no categories', async () => {
    categories.list.mockResolvedValue([])
    const wrapper = await render()

    await wrapper.get('.filters .btn-primary').trigger('click')

    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.text()).toContain('Add a category in')
  })

  it('edits an expense with its current values', async () => {
    expenses.update.mockResolvedValue(expense({ id: 2 }))
    const wrapper = await render()

    await wrapper.findAll('.expense-row')[0]!.get('.btn-ghost').trigger('click')
    const form = wrapper.get('.expense-item form')
    expect(form.get<HTMLInputElement>('input[name="amount"]').element.value).toBe('45,20')
    expect(form.get<HTMLInputElement>('input[name="shop"]').element.value).toBe('Lidl')

    await form.get('input[name="amount"]').setValue('50')
    await form.get('input[name="shop"]').setValue('')
    await form.trigger('submit')
    await flushPromises()

    expect(expenses.update).toHaveBeenCalledWith(2, {
      amount: '50',
      spent_on: '2026-12-15',
      category_id: 1,
      shop: null,
      description: 'Weekly shopping',
    })
    expect(expenses.list).toHaveBeenCalledTimes(2)
    expect(wrapper.find('.expense-item form').exists()).toBe(false)
  })

  it('cancels editing without saving', async () => {
    const wrapper = await render()

    await wrapper.findAll('.expense-row')[0]!.get('.btn-ghost').trigger('click')
    await wrapper.get('.expense-item form button[type="button"]').trigger('click')

    expect(expenses.update).not.toHaveBeenCalled()
    expect(wrapper.findAll('.expense-row')).toHaveLength(2)
  })

  it('deletes an expense after confirmation', async () => {
    expenses.remove.mockResolvedValue(undefined)
    const wrapper = await render()

    await wrapper.findAll('.expense-row')[1]!.get('.btn-ghost-danger').trigger('click')
    expect(plain(wrapper.get('.delete-panel').text())).toContain('200,00 zł')

    await wrapper.get('.delete-panel .btn-danger').trigger('click')
    await flushPromises()

    expect(expenses.remove).toHaveBeenCalledWith(1)
    expect(wrapper.findAll('.expense-row')).toHaveLength(1)
    expect(plain(wrapper.get('[data-testid="total"]').text())).toBe('45,20 zł')
  })

  it('keeps the expense when deleting fails', async () => {
    expenses.remove.mockRejectedValue(new Error('Expense not found'))
    const wrapper = await render()

    await wrapper.findAll('.expense-row')[0]!.get('.btn-ghost-danger').trigger('click')
    await wrapper.get('.delete-panel .btn-danger').trigger('click')
    await flushPromises()

    expect(wrapper.get('.delete-panel').text()).toContain('Expense not found')
    expect(wrapper.findAll('.expense-row')).toHaveLength(2)
  })

  it('shows the category chart for all categories only', async () => {
    const wrapper = await render()

    const legend = wrapper.findAll('.legend-item .name').map((item) => item.text())
    expect(legend).toEqual(['Fuel', 'Food'])

    await wrapper.get('select[aria-label="Category"]').setValue(2)
    await flushPromises()

    expect(wrapper.find('.expense-chart').exists()).toBe(false)
  })
})
