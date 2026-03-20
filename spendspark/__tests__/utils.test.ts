import {
  formatCents,
  getCurrentDateString,
  monthlyEquivalentCents,
  daysUntil,
  getPeriodKey,
} from '../lib/utils'

describe('formatCents', () => {
  it('formats cents as dollars', () => {
    expect(formatCents(4750)).toBe('$47.50')
    expect(formatCents(100)).toBe('$1.00')
    expect(formatCents(0)).toBe('$0.00')
    expect(formatCents(99999)).toBe('$999.99')
  })
})

describe('getCurrentDateString', () => {
  it('returns today in YYYY-MM-DD format', () => {
    const result = getCurrentDateString()
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('monthlyEquivalentCents', () => {
  it('returns same amount for monthly', () => {
    expect(monthlyEquivalentCents(999, 'monthly')).toBe(999)
  })

  it('divides by 12 for annual', () => {
    expect(monthlyEquivalentCents(1200, 'annual')).toBe(100)
  })

  it('multiplies weekly by 52/12', () => {
    expect(monthlyEquivalentCents(100, 'weekly')).toBe(Math.round(100 * 52 / 12))
  })
})

describe('daysUntil', () => {
  it('returns negative for past dates', () => {
    const past = '2020-01-01'
    expect(daysUntil(past)).toBeLessThan(0)
  })

  it('returns positive for future dates', () => {
    const future = '2099-12-31'
    expect(daysUntil(future)).toBeGreaterThan(0)
  })
})

describe('getPeriodKey', () => {
  it('returns YYYY-MM format', () => {
    const result = getPeriodKey()
    expect(result).toMatch(/^\d{4}-\d{2}$/)
  })

  it('uses provided date', () => {
    const date = new Date('2025-03-15')
    expect(getPeriodKey(date)).toBe('2025-03')
  })
})
