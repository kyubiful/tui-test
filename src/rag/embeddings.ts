import { embed, embedMany } from 'ai'
import { embeddingModel } from './provider'

/**
 * Generate an embedding for a single text string.
 * Used for query-time embedding.
 * Returns a single number[] vector.
 */
export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: embeddingModel,
    value: text
  })
  return embedding
}

/**
 * Generate embeddings for multiple text chunks in a single batch call.
 * Used during ingestion.
 * Returns number[][] — one vector per input text, in the same order.
 * Returns [] immediately for empty input (no API call made).
 */
export async function embedTexts(
  texts: string[],
  signal?: AbortSignal
): Promise<number[][]> {
  if (texts.length === 0) return []
  const { embeddings } = await embedMany({
    model: embeddingModel,
    values: texts,
    abortSignal: signal
  })
  return embeddings
}
