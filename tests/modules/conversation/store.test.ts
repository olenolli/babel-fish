import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useConversationStore } from '@/modules/conversation/store'
import type { Turn } from '@/types'

function makeTurn(id: string, at = Date.now()): Turn {
  return { id, at, sourceLang: 'en', targetLang: 'fi', input: 'hi', output: 'hei', mode: 'text' }
}

describe('useConversationStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts empty', () => {
    const store = useConversationStore()
    expect(store.turns).toHaveLength(0)
  })

  it('addTurn appends a turn', () => {
    const store = useConversationStore()
    store.addTurn(makeTurn('a'))
    expect(store.turns).toHaveLength(1)
  })

  it('clear() empties all turns', () => {
    const store = useConversationStore()
    store.addTurn(makeTurn('a'))
    store.addTurn(makeTurn('b'))
    store.clear()
    expect(store.turns).toHaveLength(0)
  })

  it('recentTurns(4) returns last 4 in chronological order', () => {
    const store = useConversationStore()
    for (let i = 0; i < 6; i++) store.addTurn(makeTurn(String(i), i))
    const recent = store.recentTurns(4)
    expect(recent).toHaveLength(4)
    expect(recent[0]!.id).toBe('2')
    expect(recent[3]!.id).toBe('5')
  })

  it('recentTurns(4) returns all when fewer than 4', () => {
    const store = useConversationStore()
    store.addTurn(makeTurn('a'))
    store.addTurn(makeTurn('b'))
    expect(store.recentTurns(4)).toHaveLength(2)
  })

  it('recentTurns() does not throw on empty store', () => {
    const store = useConversationStore()
    expect(() => store.recentTurns(4)).not.toThrow()
    expect(store.recentTurns(4)).toHaveLength(0)
  })
})
