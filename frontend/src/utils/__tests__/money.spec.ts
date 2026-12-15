import { describe, expect, it } from 'vitest'

import { formatCents, formatMoney, toCents } from '@/utils/money'

describe('money', () => {
  it('converts amounts to whole cents', () => {
    expect(toCents('12.50')).toBe(1250)
    expect(toCents('0.10') + toCents('0.20')).toBe(30)
    expect(toCents(19.99)).toBe(1999)
  })

  it('formats amounts as PLN', () => {
    expect(formatMoney('1234.5')).toBe('PLN\u00a01,234.50')
    expect(formatCents(30)).toBe('PLN\u00a00.30')
  })
})
