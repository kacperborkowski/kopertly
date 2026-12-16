import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, budgetsApi, categoriesApi, type Budget, type BudgetSummary } from '@/api'
import { useBudgetsStore } from '@/stores/budgets'
import BudgetView from '@/views/BudgetView.vue'

vi.mock('@/api/categories')
vi.mock('@/api/budgets')

const categories = vi.mocked(categoriesApi)
const budgets = vi.mocked(budgetsApi)
const plain = (text: string) => text.replace(/\s/g, ' ')

const food = { id: 1, name: 'Food', color: '#4caf50' }
const fuel = { id: 2, name: 'Fuel', color: '#2196f3' }

const december: Budget = {
  month: '2026-12',
  income: '5000.00',
  allocations: [{ category_id: 1, amount: '1200.50' }],
}

const summary: BudgetSummary = {
  month: '2026-12',
  has_budget: true,
  income: '5000.00',
  planned_total: '1200.50',
  spent_total: '200.00',
  remaining_total: '1000.50',
  unallocated: '3799.50',
  categories: [
    {
      category_id: 1,
      name: 'Food',
      color: '#4caf50',
      planned: '1200.50',
      spent: '200.00',
      remaining: '1000.50',
    },
  ],
}

async function render() {
  useBudgetsStore().month = '2026-12'
  const wrapper = mount(BudgetView, { global: { stubs: { RouterLink: true } } })
  await flushPromises()
  return wrapper
}

function input(wrapper: Awaited<ReturnType<typeof render>>, name: string) {
  return wrapper.get<HTMLInputElement>(`input[name="${name}"]`)
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  categories.list.mockResolvedValue([food, fuel])
  budgets.get.mockResolvedValue(december)
  budgets.summary.mockResolvedValue(summary)
})

describe('BudgetView', () => {
  it('fills the planner with the saved plan', async () => {
    const wrapper = await render()

    expect(budgets.get).toHaveBeenCalledWith('2026-12')
    expect(input(wrapper, 'income').element.value).toBe('5000,00')
    expect(input(wrapper, 'category-1').element.value).toBe('1200,50')
    expect(input(wrapper, 'category-2').element.value).toBe('')
    expect(plain(wrapper.get('[data-testid="planned"]').text())).toBe('1 200,50 zł')
    expect(plain(wrapper.get('[data-testid="left"]').text())).toBe('3 799,50 zł')
  })

  it('updates totals while typing and warns when over income', async () => {
    const wrapper = await render()

    await input(wrapper, 'category-2').setValue('4000')

    expect(plain(wrapper.get('[data-testid="planned"]').text())).toBe('5 200,50 zł')
    expect(wrapper.text()).toContain('Over income by')
    expect(plain(wrapper.get('[data-testid="left"]').text())).toBe('200,50 zł')
  })

  it('saves only categories with an amount', async () => {
    budgets.save.mockImplementation(async (_month, data) => ({
      month: '2026-12',
      income: String(data.income),
      allocations: data.allocations.map((a) => ({ ...a, amount: String(a.amount) })),
    }))
    const wrapper = await render()

    await input(wrapper, 'income').setValue('5 500')
    await input(wrapper, 'category-1').setValue('')
    await input(wrapper, 'category-2').setValue('300,5')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(budgets.save).toHaveBeenCalledWith('2026-12', {
      income: '5500',
      allocations: [{ category_id: 2, amount: '300.5' }],
    })
    expect(wrapper.text()).toContain('Plan saved')
  })

  it('blocks saving invalid amounts', async () => {
    const wrapper = await render()

    await input(wrapper, 'category-2').setValue('dużo')
    await wrapper.get('form').trigger('submit')

    expect(budgets.save).not.toHaveBeenCalled()
    expect(input(wrapper, 'category-2').attributes('aria-invalid')).toBe('true')
    expect(wrapper.text()).toContain('Fix the highlighted amounts')
  })

  it('offers copy and blank plan when month has no plan', async () => {
    budgets.get.mockRejectedValue(new ApiError(404, 'No budget for 2026-12'))
    const wrapper = await render()

    expect(wrapper.text()).toContain('There is no plan for December 2026 yet.')
    expect(wrapper.text()).toContain('Copy from November 2026')
    expect(wrapper.find('form').exists()).toBe(false)

    await wrapper.findAll('.empty button')[1]!.trigger('click')

    expect(input(wrapper, 'income').element.value).toBe('')
  })

  it('copies the previous month', async () => {
    budgets.get.mockRejectedValue(new ApiError(404, 'No budget for 2026-12'))
    budgets.copyPrevious.mockResolvedValue(december)
    const wrapper = await render()

    await wrapper.get('.empty .btn-primary').trigger('click')
    await flushPromises()

    expect(budgets.copyPrevious).toHaveBeenCalledWith('2026-12')
    expect(input(wrapper, 'category-1').element.value).toBe('1200,50')
  })

  it('explains when the previous month has no plan', async () => {
    budgets.get.mockRejectedValue(new ApiError(404, 'No budget for 2026-12'))
    budgets.copyPrevious.mockRejectedValue(new ApiError(404, 'No budget for 2026-11'))
    const wrapper = await render()

    await wrapper.get('.empty .btn-primary').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('No budget for 2026-11')
  })

  it('deletes the plan after confirmation', async () => {
    budgets.remove.mockResolvedValue(undefined)
    const wrapper = await render()

    await wrapper.get('.card-header .btn-ghost-danger').trigger('click')
    await wrapper.get('.delete-panel .btn-danger').trigger('click')
    await flushPromises()

    expect(budgets.remove).toHaveBeenCalledWith('2026-12')
    expect(wrapper.text()).toContain('There is no plan for December 2026 yet.')
  })

  it('loads another month after switching', async () => {
    const wrapper = await render()

    await wrapper.get('button[aria-label="Next month"]').trigger('click')
    await flushPromises()

    expect(budgets.get).toHaveBeenLastCalledWith('2027-01')
  })

  it('shows plan vs actual for the month', async () => {
    const wrapper = await render()

    expect(budgets.summary).toHaveBeenCalledWith('2026-12')
    expect(wrapper.text()).toContain('Plan vs actual')
    expect(plain(wrapper.get('.progress .row .status').text())).toBe('1 000,50 zł left')
  })

  it('hides plan vs actual when nothing is planned or spent', async () => {
    budgets.summary.mockResolvedValue({ ...summary, categories: [] })

    const wrapper = await render()

    expect(wrapper.text()).not.toContain('Plan vs actual')
  })

  it('refreshes plan vs actual after saving', async () => {
    budgets.save.mockResolvedValue(december)
    const wrapper = await render()

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(budgets.summary).toHaveBeenCalledTimes(2)
  })
})
