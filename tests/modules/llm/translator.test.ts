import { describe, it, expect, vi, beforeEach } from 'vitest'
import { translate, BudgetExceededError, TranslatorError } from '@/modules/llm/translator'
import type { Language } from '@/types'

// --- mock stores ---

const settingsStore = {
  apiKey: 'test-key',
  langA: 'en' as Language,
  langB: 'fi' as Language,
  model: 'claude-sonnet-4-6',
}

const conversationStore = {
  recentTurns: vi.fn(() => []),
}

const budgetStore = {
  assertOk: vi.fn(),
  record: vi.fn(),
}

vi.mock('@/modules/settings/store', () => ({ useSettingsStore: () => settingsStore }))
vi.mock('@/modules/conversation/store', () => ({ useConversationStore: () => conversationStore }))
vi.mock('@/modules/budget/store', () => ({ useBudgetStore: () => budgetStore }))

// --- mock Anthropic SDK ---

const mockCreate = vi.fn()
vi.mock('@/modules/llm/client', () => ({
  getClient: () => ({
    messages: { create: mockCreate },
  }),
}))

function toolUseResponse(detectedLang: Language, translation: string) {
  return {
    stop_reason: 'tool_use',
    content: [
      {
        type: 'tool_use',
        name: 'emit_translation',
        input: { detected_language: detectedLang, translation },
      },
    ],
    usage: {
      input_tokens: 50,
      output_tokens: 20,
      cache_read_input_tokens: 0,
      cache_creation_input_tokens: 0,
    },
  }
}

describe('translate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    budgetStore.assertOk.mockImplementation(() => undefined)
    conversationStore.recentTurns.mockReturnValue([])
  })

  it('returns Turn with detected lang and translation on success', async () => {
    mockCreate.mockResolvedValue(toolUseResponse('en', 'Hyvää huomenta'))

    const turn = await translate('Good morning', 'text')

    expect(turn.input).toBe('Good morning')
    expect(turn.output).toBe('Hyvää huomenta')
    expect(turn.sourceLang).toBe('en')
    expect(turn.targetLang).toBe('fi')
    expect(turn.mode).toBe('text')
    expect(typeof turn.id).toBe('string')
    expect(typeof turn.at).toBe('number')
  })

  it('calls budgetStore.assertOk before the SDK call', async () => {
    mockCreate.mockResolvedValue(toolUseResponse('en', 'Hyvää huomenta'))
    const callOrder: string[] = []
    budgetStore.assertOk.mockImplementation(() => callOrder.push('assertOk'))
    mockCreate.mockImplementation(async () => {
      callOrder.push('sdkCall')
      return toolUseResponse('en', 'Hyvää huomenta')
    })

    await translate('Hello', 'text')

    expect(callOrder).toEqual(['assertOk', 'sdkCall'])
  })

  it('records usage after successful call', async () => {
    mockCreate.mockResolvedValue(toolUseResponse('en', 'Hei'))

    await translate('Hello', 'text')

    expect(budgetStore.record).toHaveBeenCalledOnce()
    expect(budgetStore.record).toHaveBeenCalledWith(
      expect.objectContaining({ input_tokens: 50, output_tokens: 20 }),
      'claude-sonnet-4-6',
    )
  })

  it('throws BudgetExceededError without calling SDK when budget is blocked', async () => {
    budgetStore.assertOk.mockImplementation(() => {
      throw new BudgetExceededError()
    })

    await expect(translate('Hello', 'text')).rejects.toBeInstanceOf(BudgetExceededError)
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('throws TranslatorError when stop_reason is not tool_use', async () => {
    mockCreate.mockResolvedValue({
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'I cannot help with that.' }],
      usage: { input_tokens: 10, output_tokens: 5 },
    })

    await expect(translate('Hello', 'text')).rejects.toBeInstanceOf(TranslatorError)
  })

  it('surfaces network errors as TranslatorError', async () => {
    mockCreate.mockRejectedValue(new Error('Network error'))

    await expect(translate('Hello', 'text')).rejects.toBeInstanceOf(TranslatorError)
  })

  it('surfaces 401 as TranslatorError with auth message', async () => {
    const err = Object.assign(new Error('Unauthorized'), { status: 401 })
    mockCreate.mockRejectedValue(err)

    const result = translate('Hello', 'text')
    await expect(result).rejects.toBeInstanceOf(TranslatorError)
    await expect(result).rejects.toMatchObject({ message: expect.stringMatching(/key|auth/i) })
  })

  it('surfaces 429 as TranslatorError with rate limit message', async () => {
    const err = Object.assign(new Error('Too Many Requests'), { status: 429 })
    mockCreate.mockRejectedValue(err)

    const result = translate('Hello', 'text')
    await expect(result).rejects.toBeInstanceOf(TranslatorError)
    await expect(result).rejects.toMatchObject({ message: expect.stringMatching(/rate|limit/i) })
  })
})
