import type { Money } from '@/api'

const formatter = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  useGrouping: 'always',
})

export function toCents(amount: Money | number): number {
  return Math.round(Number(amount) * 100)
}

export function formatMoney(amount: Money | number): string {
  return formatter.format(Number(amount))
}

export function formatCents(cents: number): string {
  return formatter.format(cents / 100)
}
