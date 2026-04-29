import Anthropic from '@anthropic-ai/sdk'
import { useSettingsStore } from '@/modules/settings/store'

let client: Anthropic | null = null
let lastKey = ''

export function getClient(): Anthropic {
  const { apiKey } = useSettingsStore()
  if (!client || apiKey !== lastKey) {
    client = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true,
      defaultHeaders: { 'anthropic-dangerous-direct-browser-access': 'true' },
    })
    lastKey = apiKey
  }
  return client
}
