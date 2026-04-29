import { defineStore } from 'pinia'
import type { Language } from '@/types'

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    apiKey: '' as string,
    langA: 'en' as Language,
    langB: 'fi' as Language,
    speakAloud: true,
    model: 'claude-sonnet-4-6',
    budgetCapUsd: 5,
  }),
  actions: {
    setLanguagePair(a: Language, b: Language) {
      if (a === b) throw new Error('langA and langB must differ')
      this.langA = a
      this.langB = b
    },
  },
  persist: {
    key: 'babel-fish.settings.v1',
  },
})
