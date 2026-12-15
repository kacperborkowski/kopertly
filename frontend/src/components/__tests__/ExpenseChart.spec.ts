import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import ExpenseChart from '@/components/ExpenseChart.vue'

vi.mock('vue-chartjs', () => ({ Doughnut: { template: '<canvas />' } }))

const plain = (text: string) => text.replace(/\s/g, ' ')

describe('ExpenseChart', () => {
  it('lists categories with share and amount', () => {
    const wrapper = mount(ExpenseChart, {
      props: {
        totals: [
          { categoryId: 2, name: 'Fuel', color: '#2196f3', cents: 7500, share: 0.75 },
          { categoryId: 1, name: 'Food', color: '#4caf50', cents: 2500, share: 0.25 },
        ],
      },
    })

    const items = wrapper.findAll('.legend-item').map((item) => plain(item.text()))
    expect(items).toEqual(['Fuel75%75,00 zł', 'Food25%25,00 zł'])
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Expenses by category')
  })
})
