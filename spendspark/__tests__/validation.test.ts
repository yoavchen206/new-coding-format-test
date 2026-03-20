import {
  CreateExpenseSchema,
  CreateSubscriptionSchema,
  CreateGoalSchema,
  AddContributionSchema,
} from '../lib/validation'

describe('CreateExpenseSchema', () => {
  it('validates a valid expense', () => {
    const result = CreateExpenseSchema.safeParse({
      amount_cents: 4750,
      category: 'fashion',
    })
    expect(result.success).toBe(true)
  })

  it('rejects negative amount', () => {
    const result = CreateExpenseSchema.safeParse({
      amount_cents: -100,
      category: 'fashion',
    })
    expect(result.success).toBe(false)
  })

  it('rejects zero amount', () => {
    const result = CreateExpenseSchema.safeParse({
      amount_cents: 0,
      category: 'fashion',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid category', () => {
    const result = CreateExpenseSchema.safeParse({
      amount_cents: 100,
      category: 'invalid_category',
    })
    expect(result.success).toBe(false)
  })

  it('rejects description over 100 chars', () => {
    const result = CreateExpenseSchema.safeParse({
      amount_cents: 100,
      category: 'other',
      description: 'a'.repeat(101),
    })
    expect(result.success).toBe(false)
  })

  it('accepts optional fields', () => {
    const result = CreateExpenseSchema.safeParse({
      amount_cents: 100,
      category: 'food_and_drink',
      description: 'Coffee',
      expense_date: '2025-01-15',
    })
    expect(result.success).toBe(true)
  })
})

describe('CreateGoalSchema', () => {
  it('validates a valid goal', () => {
    const result = CreateGoalSchema.safeParse({
      name: 'Trip to Japan',
      target_amount_cents: 300000,
    })
    expect(result.success).toBe(true)
  })

  it('rejects empty name', () => {
    const result = CreateGoalSchema.safeParse({
      name: '',
      target_amount_cents: 300000,
    })
    expect(result.success).toBe(false)
  })

  it('rejects name over 40 chars', () => {
    const result = CreateGoalSchema.safeParse({
      name: 'a'.repeat(41),
      target_amount_cents: 300000,
    })
    expect(result.success).toBe(false)
  })

  it('rejects zero target', () => {
    const result = CreateGoalSchema.safeParse({
      name: 'My Goal',
      target_amount_cents: 0,
    })
    expect(result.success).toBe(false)
  })
})

describe('CreateSubscriptionSchema', () => {
  it('validates a valid subscription', () => {
    const result = CreateSubscriptionSchema.safeParse({
      name: 'Spotify',
      amount_cents: 999,
      frequency: 'monthly',
      next_renewal_date: '2025-02-01',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid frequency', () => {
    const result = CreateSubscriptionSchema.safeParse({
      name: 'Spotify',
      amount_cents: 999,
      frequency: 'daily',
      next_renewal_date: '2025-02-01',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid date format', () => {
    const result = CreateSubscriptionSchema.safeParse({
      name: 'Spotify',
      amount_cents: 999,
      frequency: 'monthly',
      next_renewal_date: '01-02-2025',
    })
    expect(result.success).toBe(false)
  })
})

describe('AddContributionSchema', () => {
  it('validates a valid contribution', () => {
    const result = AddContributionSchema.safeParse({ amount_cents: 25000 })
    expect(result.success).toBe(true)
  })

  it('rejects zero amount', () => {
    const result = AddContributionSchema.safeParse({ amount_cents: 0 })
    expect(result.success).toBe(false)
  })

  it('accepts optional note', () => {
    const result = AddContributionSchema.safeParse({
      amount_cents: 25000,
      note: 'Birthday money',
    })
    expect(result.success).toBe(true)
  })
})
