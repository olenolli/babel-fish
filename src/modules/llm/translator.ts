import type Anthropic from '@anthropic-ai/sdk'
import { getClient } from './client'
import { buildTranslateRequest } from '@/modules/prompts/translate'
import { useSettingsStore } from '@/modules/settings/store'
import { useConversationStore } from '@/modules/conversation/store'
import { useBudgetStore } from '@/modules/budget/store'
import type { Turn, Language } from '@/types'

export class BudgetExceededError extends Error {
  constructor() {
    super('Monthly budget cap reached. Increase the limit in settings.')
    this.name = 'BudgetExceededError'
  }
}

export class TranslatorError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TranslatorError'
  }
}

export async function translate(text: string, mode: Turn['mode']): Promise<Turn> {
  const settings = useSettingsStore()
  const conversation = useConversationStore()
  const budget = useBudgetStore()

  budget.assertOk()

  const history = conversation.recentTurns(4).flatMap((t) => [
    { role: 'user' as const, content: t.input },
    { role: 'assistant' as const, content: t.output },
  ])

  const request = buildTranslateRequest({
    langA: settings.langA,
    langB: settings.langB,
    text,
    history,
  })

  let response: Anthropic.Message
  try {
    response = await getClient().messages.create({
      model: settings.model,
      max_tokens: 1024,
      system: request.system,
      messages: request.messages as Anthropic.MessageParam[],
      tools: request.tools as unknown as Anthropic.Tool[],
      tool_choice: request.tool_choice as Anthropic.ToolChoiceTool,
    })
  } catch (err) {
    const e = err as { status?: number; message?: string }
    if (e.status === 401) throw new TranslatorError('Invalid API key. Check your key in settings.')
    if (e.status === 429) throw new TranslatorError('Rate limit reached. Try again in a moment.')
    throw new TranslatorError(e.message ?? 'Network error. Check your connection.')
  }

  if (response.stop_reason !== 'tool_use') {
    throw new TranslatorError('Unexpected model response. Please try again.')
  }

  const toolBlock = response.content.find((b) => b.type === 'tool_use')
  if (!toolBlock || toolBlock.type !== 'tool_use') {
    throw new TranslatorError('Model did not call the translation tool.')
  }

  const input = toolBlock.input as { detected_language: Language; translation: string }

  budget.record(response.usage, settings.model)

  const sourceLang = input.detected_language
  const targetLang = sourceLang === settings.langA ? settings.langB : settings.langA

  return {
    id: crypto.randomUUID(),
    at: Date.now(),
    sourceLang,
    targetLang,
    input: text,
    output: input.translation,
    mode,
  }
}
