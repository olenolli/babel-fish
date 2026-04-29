import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useSettingsStore } from '@/modules/settings/store'

describe('useSettingsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('has sensible defaults', () => {
    const store = useSettingsStore()
    expect(store.apiKey).toBe('')
    expect(store.langA).toBe('en')
    expect(store.langB).toBe('fi')
    expect(store.speakAloud).toBe(true)
    expect(store.model).toBe('claude-sonnet-4-6')
    expect(store.budgetCapUsd).toBe(5)
  })

  it('setLanguagePair updates both languages', () => {
    const store = useSettingsStore()
    store.setLanguagePair('de', 'pt')
    expect(store.langA).toBe('de')
    expect(store.langB).toBe('pt')
  })

  it('setLanguagePair rejects identical languages', () => {
    const store = useSettingsStore()
    expect(() => store.setLanguagePair('en', 'en')).toThrow()
  })

  it('allows updating apiKey', () => {
    const store = useSettingsStore()
    store.apiKey = 'sk-ant-test'
    expect(store.apiKey).toBe('sk-ant-test')
  })

  it('allows toggling speakAloud', () => {
    const store = useSettingsStore()
    store.speakAloud = false
    expect(store.speakAloud).toBe(false)
  })
})
