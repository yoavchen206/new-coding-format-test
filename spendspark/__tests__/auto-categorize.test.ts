import { autoCategorize } from '../lib/auto-categorize'

describe('autoCategorize', () => {
  it('returns other for empty string', () => {
    const result = autoCategorize('')
    expect(result.suggested).toBe('other')
    expect(result.confidence).toBe('none')
    expect(result.matchedKeyword).toBeNull()
  })

  it('categorizes Spotify as subscriptions', () => {
    const result = autoCategorize('Spotify')
    expect(result.suggested).toBe('subscriptions')
    expect(result.confidence).not.toBe('none')
  })

  it('categorizes Zara as fashion', () => {
    const result = autoCategorize('Zara')
    expect(result.suggested).toBe('fashion')
    expect(result.confidence).not.toBe('none')
  })

  it('categorizes Uber Eats as food', () => {
    const result = autoCategorize('Uber Eats')
    expect(result.suggested).toBe('food_and_drink')
    expect(result.confidence).not.toBe('none')
  })

  it('categorizes McDonald as food', () => {
    const result = autoCategorize("McDonald's")
    expect(result.suggested).toBe('food_and_drink')
  })

  it('categorizes Netflix as entertainment or subscriptions', () => {
    const result = autoCategorize('Netflix')
    expect(['entertainment', 'subscriptions']).toContain(result.suggested)
  })

  it('categorizes Uber as transport', () => {
    const result = autoCategorize('Uber')
    expect(result.suggested).toBe('transport')
  })

  it('returns low confidence for unknown merchant', () => {
    const result = autoCategorize('XYZUnknownMerchant123')
    expect(result.suggested).toBe('other')
    expect(result.confidence).toBe('low')
  })

  it('is case insensitive', () => {
    const result1 = autoCategorize('ZARA')
    const result2 = autoCategorize('zara')
    expect(result1.suggested).toBe(result2.suggested)
  })
})
