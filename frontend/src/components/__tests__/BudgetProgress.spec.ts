import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { BudgetSummary } from '@/api'
import BudgetProgress from '@/components/BudgetProgress.vue'

const plain = (text: string) => text.replace(/\s/g, ' ')

const summary: BudgetSummary = {
  month: '2026-12',
  has_budget: true,
  income: '5000.00',
  planned_total: '1500.00',
  spent_total: '1650.00',
  remaining_total: '-150.00',
  unallocated: '3500.00',
  categories: [
    {
      category_id: 1,
      name: 'Food',
      color: '#4caf50',
      planned: '1000.00',
      spent: '250.00',
      remaining: '750.00',
    },
    {
      category_id: 2,
      name: 'Fuel',
      color: '#2196f3',
      planned: '500.00',
      spent: '620.00',
      remaining: '-120.00',
    },
    {
      category_id: 3,
      name: 'Gifts',
      color: '#e91e63',
      planned: '0.00',
      spent: '30.00',
      remaining: '-30.00',
    },
  ],
}

function render() {
  return mount(BudgetProgress, { props: { summary } })
}

describe('BudgetProgress', () => {
  it('shows totals and warns when over plan', () => {
    const wrapper = render()

    expect(plain(wrapper.get('[data-testid="spent-total"]').text())).toBe('1 650,00 zł')
    expect(plain(wrapper.text())).toContain('of 1 500,00 zł planned')
    expect(wrapper.text()).toContain('Over plan by')
    expect(plain(wrapper.get('[data-testid="remaining-total"]').text())).toBe('150,00 zł')
  })

  it('shows progress and status for each envelope', () => {
    const wrapper = render()
    const rows = wrapper.findAll('.row')

    expect(plain(rows[0]!.get('.status').text())).toBe('750,00 zł left')
    expect(rows[0]!.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('25')
    expect(rows[0]!.classes()).not.toContain('over')

    expect(plain(rows[1]!.get('.status').text())).toBe('120,00 zł over')
    expect(rows[1]!.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('100')
    expect(rows[1]!.classes()).toContain('over')

    expect(rows[2]!.get('.status').text()).toBe('Not planned')
    expect(plain(rows[2]!.get('.amounts').text())).toBe('30,00 zł spent')
  })
})
