import { describe, it, expect } from 'vitest'
import { buildTranslateRequest } from '@/modules/prompts/translate'
import type { Language } from '@/types'

const LANGUAGE_PAIRS: [Language, Language][] = [
  ['en', 'fi'],
  ['en', 'et'],
  ['en', 'de'],
  ['en', 'pt'],
  ['fi', 'et'],
  ['fi', 'de'],
  ['fi', 'pt'],
  ['et', 'de'],
  ['et', 'pt'],
  ['de', 'pt'],
]

describe('buildTranslateRequest', () => {
  it('returns required top-level fields', () => {
    const result = buildTranslateRequest({ langA: 'en', langB: 'fi', text: 'Hello', history: [] })
    expect(result).toHaveProperty('system')
    expect(result).toHaveProperty('messages')
    expect(result).toHaveProperty('tools')
    expect(result).toHaveProperty('tool_choice')
  })

  it('forces emit_translation tool call', () => {
    const result = buildTranslateRequest({ langA: 'en', langB: 'fi', text: 'Hello', history: [] })
    expect(result.tool_choice).toEqual({ type: 'tool', name: 'emit_translation' })
  })

  it('includes emit_translation tool with correct schema', () => {
    const result = buildTranslateRequest({ langA: 'en', langB: 'fi', text: 'Hello', history: [] })
    const tool = result.tools.find((t) => t.name === 'emit_translation')
    expect(tool).toBeDefined()
    expect(tool!.input_schema.required).toEqual(
      expect.arrayContaining(['detected_language', 'translation']),
    )
    const langs = tool!.input_schema.properties['detected_language'].enum
    expect(langs).toEqual(expect.arrayContaining(['en', 'fi', 'et', 'de', 'pt']))
  })

  it('includes both languages in system prompt', () => {
    const result = buildTranslateRequest({ langA: 'en', langB: 'fi', text: 'Hello', history: [] })
    expect(result.system).toMatch(/English/i)
    expect(result.system).toMatch(/Finnish/i)
  })

  it('last message contains the user text', () => {
    const result = buildTranslateRequest({
      langA: 'en',
      langB: 'fi',
      text: 'Good morning',
      history: [],
    })
    const last = result.messages[result.messages.length - 1]
    expect(last.role).toBe('user')
    expect(JSON.stringify(last.content)).toContain('Good morning')
  })

  it.each(LANGUAGE_PAIRS)('works for pair %s / %s', (langA, langB) => {
    const result = buildTranslateRequest({ langA, langB, text: 'test', history: [] })
    expect(result.tool_choice).toEqual({ type: 'tool', name: 'emit_translation' })
    expect(result.messages.length).toBeGreaterThanOrEqual(1)
  })

  it('prepends history turns as alternating user/assistant messages', () => {
    const history = [
      { role: 'user' as const, content: 'Hi' },
      { role: 'assistant' as const, content: 'Hei' },
    ]
    const result = buildTranslateRequest({
      langA: 'en',
      langB: 'fi',
      text: 'How are you',
      history,
    })
    expect(result.messages[0]!.role).toBe('user')
    expect(result.messages[1]!.role).toBe('assistant')
    expect(result.messages[result.messages.length - 1]!.role).toBe('user')
  })

  it('limits history to 4 most recent messages (2 turns)', () => {
    const history = Array.from({ length: 10 }, (_, i) => ({
      role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      content: `msg ${i}`,
    }))
    const result = buildTranslateRequest({
      langA: 'en',
      langB: 'fi',
      text: 'latest',
      history,
    })
    // 4 history messages + 1 current = 5
    expect(result.messages.length).toBe(5)
  })
})
