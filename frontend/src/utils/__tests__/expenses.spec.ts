import { describe, expect, it } from 'vitest'

import type { Expense } from '@/api'
import { totalsByCategory } from '@/utils/expenses'

const categories = [
  { id: 1, name: 'Food', color: '#4caf50' },
  { id: 2, name: 'Fuel', color: '#2196f3' },
]

function expense(id: number, categoryId: number, amount: string): Expense {
  return {
    id,
    amount,
    spent_on: '2026-12-01',
    category_id: categoryId,
    shop: null,
    description: null,
  }
}

describe('totalsByCategory', () => {
  it('sums expenses per category, largest first', () => {
    const totals = totalsByCategory(
      [expense(1, 1, '10.10'), expense(2, 2, '60.00'), expense(3, 1, '19.90')],
      categories,
    )

    expect(totals).toEqual([
      { categoryId: 2, name: 'Fuel', color: '#2196f3', cents: 6000, share: 0.6666666666666666 },
      { categoryId: 1, name: 'Food', color: '#4caf50', cents: 3000, share: 0.3333333333333333 },
    ])
  })

  it('handles categories that are not loaded yet', () => {
    const [total] = totalsByCategory([expense(1, 9, '5.00')], categories)

    expect(total).toMatchObject({ categoryId: 9, name: '…', color: '#9e9e9e', share: 1 })
  })

  it('returns nothing for no expenses', () => {
    expect(totalsByCategory([], categories)).toEqual([])
  })
})
