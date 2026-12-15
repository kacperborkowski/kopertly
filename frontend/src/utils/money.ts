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

export function parseAmount(input: string): string | null {
  const normalized = input.replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  if (Number(normalized) <= 0) return null
  return normalized
}

export function toAmountInput(amount: Money): string {
  return amount.replace('.', ',')
}
