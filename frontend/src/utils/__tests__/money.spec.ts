import { describe, expect, it } from 'vitest'

import {
  formatCents,
  formatMoney,
  parseAmount,
  parsePlanAmount,
  toAmountInput,
  toCents,
} from '@/utils/money'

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

describe('parseAmount', () => {
  it('accepts dot, comma and spaces', () => {
    expect(parseAmount('12,5')).toBe('12.5')
    expect(parseAmount(' 1 234.56 ')).toBe('1234.56')
    expect(parseAmount('7')).toBe('7')
  })

  it('rejects invalid, zero and too precise amounts', () => {
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('1.234')).toBeNull()
    expect(parseAmount('1,2,3')).toBeNull()
  })
})

describe('toAmountInput', () => {
  it('uses a comma for the form field', () => {
    expect(toAmountInput('12.50')).toBe('12,50')
  })
})

describe('parsePlanAmount', () => {
  it('treats empty as zero and allows zero', () => {
    expect(parsePlanAmount('')).toBe('0')
    expect(parsePlanAmount('  ')).toBe('0')
    expect(parsePlanAmount('0')).toBe('0')
    expect(parsePlanAmount('1 200,5')).toBe('1200.5')
  })

  it('rejects text and negatives', () => {
    expect(parsePlanAmount('abc')).toBeNull()
    expect(parsePlanAmount('-1')).toBeNull()
  })
})
