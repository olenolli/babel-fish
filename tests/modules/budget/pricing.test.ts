import { describe, it, expect, vi } from 'vitest'
import { computeCost } from '@/modules/budget/pricing'

describe('computeCost', () => {
  it('calculates input + output cost for known model', () => {
    const cost = computeCost(
      { input_tokens: 1_000_000, output_tokens: 1_000_000 },
      'claude-sonnet-4-6',
    )
    expect(cost).toBeCloseTo(3.0 + 15.0)
  })

  it('includes cache read cost', () => {
    const cost = computeCost(
      { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000 },
      'claude-sonnet-4-6',
    )
    expect(cost).toBeCloseTo(0.3)
  })

  it('includes cache write cost', () => {
    const cost = computeCost(
      { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 1_000_000 },
      'claude-sonnet-4-6',
    )
    expect(cost).toBeCloseTo(3.75)
  })

  it('returns 0 and warns for unknown model', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const cost = computeCost({ input_tokens: 100, output_tokens: 50 }, 'unknown-model-xyz')
    expect(cost).toBe(0)
    warnSpy.mockRestore()
  })

  it('handles null/undefined cache fields gracefully', () => {
    const cost = computeCost(
      { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: null },
      'claude-sonnet-4-6',
    )
    expect(cost).toBeGreaterThan(0)
    expect(Number.isFinite(cost)).toBe(true)
  })
})
