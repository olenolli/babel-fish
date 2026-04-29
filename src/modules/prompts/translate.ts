import type { Language } from '@/types'
import { LANGUAGE_NAMES } from '@/types'

export interface HistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface TranslateRequest {
  system: string
  messages: { role: 'user' | 'assistant'; content: string }[]
  tools: EmitTranslationTool[]
  tool_choice: { type: 'tool'; name: 'emit_translation' }
}

interface EmitTranslationTool {
  name: 'emit_translation'
  description: string
  input_schema: {
    type: 'object'
    required: ['detected_language', 'translation']
    properties: {
      detected_language: { type: 'string'; enum: Language[] }
      translation: { type: 'string' }
    }
  }
}

const EMIT_TRANSLATION_TOOL: EmitTranslationTool = {
  name: 'emit_translation',
  description: 'Emit the detected source language and translated text.',
  input_schema: {
    type: 'object',
    required: ['detected_language', 'translation'],
    properties: {
      detected_language: {
        type: 'string',
        enum: ['en', 'fi', 'et', 'de', 'pt'],
      },
      translation: { type: 'string' },
    },
  },
}

export function buildTranslateRequest(params: {
  langA: Language
  langB: Language
  text: string
  history: HistoryMessage[]
}): TranslateRequest {
  const { langA, langB, text, history } = params
  const nameA = LANGUAGE_NAMES[langA]
  const nameB = LANGUAGE_NAMES[langB]

  const system = `You are a bilingual translator between ${nameA} and ${nameB}. Always respond by calling the emit_translation tool with the detected source language and the translated text in the other language. Never include commentary.`

  const recentHistory = history.slice(-4)

  const messages: { role: 'user' | 'assistant'; content: string }[] = [
    ...recentHistory,
    { role: 'user', content: text },
  ]

  return {
    system,
    messages,
    tools: [EMIT_TRANSLATION_TOOL],
    tool_choice: { type: 'tool', name: 'emit_translation' },
  }
}
