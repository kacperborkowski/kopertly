import { describe, expect, it } from 'vitest'

import { currentMonth, formatDay, formatMonth, shiftMonth } from '@/utils/dates'

describe('dates', () => {
  it('returns current month as YYYY-MM', () => {
    expect(currentMonth(new Date(2026, 0, 31))).toBe('2026-01')
  })

  it('shifts months across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-05', 0)).toBe('2026-05')
  })

  it('formats month and day in English', () => {
    expect(formatMonth('2026-12')).toBe('December 2026')
    expect(formatDay('2026-12-15')).toBe('Tue, Dec 15')
  })
})
