import { describe, expect, it } from 'vitest'

import { formatCents, formatMoney, toCents } from '@/utils/money'

const plain = (text: string) => text.replace(/\s/g, ' ')

describe('money', () => {
  it('converts amounts to whole cents', () => {
    expect(toCents('12.50')).toBe(1250)
    expect(toCents('0.10') + toCents('0.20')).toBe(30)
    expect(toCents(19.99)).toBe(1999)
  })

  it('formats amounts in Polish notation', () => {
    expect(plain(formatMoney('1234.5'))).toBe('1 234,50 zł')
    expect(plain(formatMoney('12345'))).toBe('12 345,00 zł')
    expect(plain(formatCents(30))).toBe('0,30 zł')
  })
})
