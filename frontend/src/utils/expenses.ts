import type { Category, Expense } from '@/api'
import { toCents } from '@/utils/money'

export interface CategoryTotal {
  categoryId: number
  name: string
  color: string
  cents: number
  share: number
}

const UNKNOWN_COLOR = '#9e9e9e'

export function totalsByCategory(expenses: Expense[], categories: Category[]): CategoryTotal[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const cents = new Map<number, number>()
  for (const expense of expenses) {
    cents.set(expense.category_id, (cents.get(expense.category_id) ?? 0) + toCents(expense.amount))
  }
  const total = [...cents.values()].reduce((sum, value) => sum + value, 0)

  return [...cents.entries()]
    .map(([categoryId, value]) => ({
      categoryId,
      name: byId.get(categoryId)?.name ?? '…',
      color: byId.get(categoryId)?.color ?? UNKNOWN_COLOR,
      cents: value,
      share: total > 0 ? value / total : 0,
    }))
    .sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name))
}
