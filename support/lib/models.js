// Prices in dollars per million tokens, which is also millionths of a dollar per token.
// `cacheWrite` is the price of keeping text for an hour, which is what lib/agent.js asks for:
// someone who tries a step in between often takes longer than the usual five minutes.
// Source: Anthropic's price list, December 2026. Check it before changing SUPPORT_MODEL.
export const models = {
  'claude-opus-5-6': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 8, fallbacks: true },
  'claude-sonnet-5-6': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 4, fallbacks: true },
  // This price is for prompts of up to 100,000 tokens. Ours stay far below that.
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.2, fallbacks: false },
}

// Compared on 38 made-up conversations in December 2026, graded blind: Sonnet answered as well as
// Opus for a bit over half the money. Haiku made a serious mistake in 8 to 19 of them, such as
// putting CO2 straight on a wall outlet, so don't choose it on price alone.
export const DEFAULT_MODEL = 'claude-sonnet-5-6'

// A declined request can be answered by an older model. Count it at the dearest one.
const FALLBACK_PRICE = { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 10 }

const priceOf = (model) => models[model] ?? FALLBACK_PRICE

/** What a response cost, in millionths of a dollar. */
export function costOf(response) {
  const attempts = response.usage.iterations?.length ? response.usage.iterations : [response.usage]
  const total = attempts.reduce((sum, usage) => {
    const price = priceOf(usage.model ?? response.model)
    return (
      sum +
      (usage.input_tokens ?? 0) * price.input +
      (usage.output_tokens ?? 0) * price.output +
      (usage.cache_read_input_tokens ?? 0) * price.cacheRead +
      (usage.cache_creation_input_tokens ?? 0) * price.cacheWrite
    )
  }, 0)
  return Math.ceil(total)
}

/** The most a call could cost. English is near 4 characters a token; 2.5 leaves room. */
export function worstCaseCost(model, characters, maxOutputTokens) {
  const price = priceOf(model)
  return Math.ceil((characters / 2.5) * price.cacheWrite + maxOutputTokens * price.output)
}
