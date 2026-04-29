import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBudgetStore } from '@/modules/budget/store'
import { BudgetExceededError } from '@/modules/llm/translator'

function usage(input = 100, output = 50) {
  return { input_tokens: input, output_tokens: output }
}

describe('useBudgetStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts at ok status', () => {
    const store = useBudgetStore()
    expect(store.status).toBe('ok')
  })

  it('transitions to warn at 80% of cap', () => {
    const store = useBudgetStore()
    store.capUsd = 1
    store.totalUsd = 0.8
    expect(store.status).toBe('warn')
  })

  it('transitions to blocked at 100% of cap', () => {
    const store = useBudgetStore()
    store.capUsd = 1
    store.totalUsd = 1.0
    expect(store.status).toBe('blocked')
  })

  it('transitions warn → blocked correctly', () => {
    const store = useBudgetStore()
    store.capUsd = 1
    store.totalUsd = 0.79
    expect(store.status).toBe('ok')
    store.totalUsd = 0.8
    expect(store.status).toBe('warn')
    store.totalUsd = 1.0
    expect(store.status).toBe('blocked')
  })

  it('record() increases totalUsd', () => {
    const store = useBudgetStore()
    store.record(usage(1_000_000, 0), 'claude-sonnet-4-6')
    expect(store.totalUsd).toBeCloseTo(3.0)
  })

  it('assertOk() throws BudgetExceededError when blocked', () => {
    const store = useBudgetStore()
    store.capUsd = 1
    store.totalUsd = 1.0
    expect(() => store.assertOk()).toThrow(BudgetExceededError)
  })

  it('assertOk() does not throw when ok', () => {
    const store = useBudgetStore()
    expect(() => store.assertOk()).not.toThrow()
  })

  it('assertOk() does not throw when warn', () => {
    const store = useBudgetStore()
    store.capUsd = 1
    store.totalUsd = 0.85
    expect(() => store.assertOk()).not.toThrow()
  })

  it('reset() clears totalUsd and stamps new periodStartIso', () => {
    vi.useFakeTimers()
    const store = useBudgetStore()
    store.totalUsd = 4.2
    const before = store.periodStartIso
    vi.advanceTimersByTime(1000)
    store.reset()
    expect(store.totalUsd).toBe(0)
    expect(store.periodStartIso).not.toBe(before)
    vi.useRealTimers()
  })

  it('unknown model records $0 without throwing', () => {
    const store = useBudgetStore()
    expect(() => store.record(usage(), 'not-a-real-model')).not.toThrow()
    expect(store.totalUsd).toBe(0)
  })
})
