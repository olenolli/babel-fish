import { defineStore } from 'pinia'
import { BudgetExceededError } from '@/modules/llm/translator'
import { computeCost } from './pricing'

type BudgetStatus = 'ok' | 'warn' | 'blocked'

export const useBudgetStore = defineStore('budget', {
  state: () => ({
    capUsd: 5,
    totalUsd: 0,
    periodStartIso: new Date().toISOString(),
  }),
  getters: {
    status(state): BudgetStatus {
      if (state.capUsd <= 0) return 'ok'
      const ratio = state.totalUsd / state.capUsd
      if (ratio >= 1) return 'blocked'
      if (ratio >= 0.8) return 'warn'
      return 'ok'
    },
  },
  actions: {
    record(
      usage: {
        input_tokens: number
        output_tokens: number
        cache_read_input_tokens?: number | null
        cache_creation_input_tokens?: number | null
      },
      model: string,
    ) {
      this.totalUsd += computeCost(usage, model)
    },
    assertOk() {
      if (this.status === 'blocked') throw new BudgetExceededError()
    },
    reset() {
      this.totalUsd = 0
      this.periodStartIso = new Date().toISOString()
    },
  },
  persist: {
    key: 'babel-fish.budget.v1',
    pick: ['capUsd', 'totalUsd', 'periodStartIso'],
  },
})
