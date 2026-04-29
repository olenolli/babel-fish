// Update manually when Anthropic changes prices.
// Prices in USD per million tokens (as of 2024-Q4).
interface ModelPricing {
  inputUsdPerMtok: number
  outputUsdPerMtok: number
  cacheReadUsdPerMtok?: number
  cacheWriteUsdPerMtok?: number
}

const PRICING: Readonly<Record<string, ModelPricing>> = Object.freeze({
  'claude-sonnet-4-6': {
    inputUsdPerMtok: 3.0,
    outputUsdPerMtok: 15.0,
    cacheReadUsdPerMtok: 0.3,
    cacheWriteUsdPerMtok: 3.75,
  },
  'claude-haiku-4-5-20251001': {
    inputUsdPerMtok: 0.8,
    outputUsdPerMtok: 4.0,
    cacheReadUsdPerMtok: 0.08,
    cacheWriteUsdPerMtok: 1.0,
  },
  'claude-opus-4-7': {
    inputUsdPerMtok: 15.0,
    outputUsdPerMtok: 75.0,
    cacheReadUsdPerMtok: 1.5,
    cacheWriteUsdPerMtok: 18.75,
  },
})

export function computeCost(
  usage: {
    input_tokens: number
    output_tokens: number
    cache_read_input_tokens?: number | null
    cache_creation_input_tokens?: number | null
  },
  model: string,
): number {
  const pricing = PRICING[model]
  if (!pricing) {
    if (import.meta.env.DEV) {
      console.warn(`[budget] Unknown model "${model}" — cost recorded as $0`)
    }
    return 0
  }

  const mtok = (n: number | null | undefined) => (n ?? 0) / 1_000_000

  return (
    mtok(usage.input_tokens) * pricing.inputUsdPerMtok +
    mtok(usage.output_tokens) * pricing.outputUsdPerMtok +
    mtok(usage.cache_read_input_tokens) * (pricing.cacheReadUsdPerMtok ?? 0) +
    mtok(usage.cache_creation_input_tokens) * (pricing.cacheWriteUsdPerMtok ?? 0)
  )
}
