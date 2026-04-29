import { defineStore } from 'pinia'
import type { Turn } from '@/types'

export const useConversationStore = defineStore('conversation', {
  state: () => ({
    turns: [] as Turn[],
  }),
  actions: {
    addTurn(turn: Turn) {
      this.turns.push(turn)
    },
    clear() {
      this.turns = []
    },
    recentTurns(n: number): Turn[] {
      return this.turns.slice(-n)
    },
  },
})
