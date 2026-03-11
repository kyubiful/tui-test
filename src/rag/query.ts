import { streamText } from 'ai'
import { chatModel } from './provider'
import { queryChunks, type RetrievedChunk } from './vectorstore'

/** Reference to a source document chunk used in a RAG response */
export type SourceRef = {
  source: string
  lineStart?: number
  page?: number
}

/** Callback invoked for each streamed text part from the LLM */
export type OnTextPart = (textPart: string) => void

const SYSTEM_PROMPT =
  'You are a helpful assistant that answers questions based ONLY on the provided context documents.\n\n' +
  'Rules:\n' +
  '- Answer ONLY from the provided context. Do not use prior knowledge.\n' +
  '- If the context is insufficient, say: "No tengo suficiente información en los documentos para responder esa pregunta."\n' +
  '- When possible, mention which source document(s) you used.\n' +
  "- Answer in the same language as the user's question.\n" +
  '- Be concise and factual.'

/**
 * Build a labeled context block from retrieved chunks.
 * Each chunk is prefixed with its source filename and chunk index
 * so the LLM can cite sources.
 */
function buildContextBlock(chunks: RetrievedChunk[]): string {
  return chunks
    .map((chunk, i) => {
      const src = chunk.metadata.source
      const page =
        chunk.metadata.page !== undefined
          ? ` (pág. ${chunk.metadata.page})`
          : ''
      const line =
        chunk.metadata.lineStart !== undefined
          ? `:${chunk.metadata.lineStart}`
          : ''
      return `[Fuente ${i + 1}: ${src}${page}${line}]\n${chunk.document}`
    })
    .join('\n\n')
}

/**
 * Extract deduplicated SourceRef[] from retrieved chunks.
 * Deduplicates by source + page + lineStart key.
 */
function extractSources(chunks: RetrievedChunk[]): SourceRef[] {
  const seen = new Set<string>()
  const sources: SourceRef[] = []

  for (const chunk of chunks) {
    const key = `${chunk.metadata.source}:${chunk.metadata.page ?? ''}:${chunk.metadata.lineStart ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)

    sources.push({
      source: chunk.metadata.source,
      page: chunk.metadata.page,
      lineStart: chunk.metadata.lineStart
    })
  }

  return sources
}

/**
 * Think-block filter state machine.
 *
 * qwen3-vl:8b emits <think>...</think> blocks before the real answer.
 * We track whether we are inside a think block and suppress those tokens.
 *
 * Handles partial token delivery (e.g., "<thi" in one chunk, "nk>" in the next)
 * by buffering the pending tag fragment.
 */
type ThinkFilter = {
  inThinkBlock: boolean
  buffer: string
}

function createThinkFilter(): ThinkFilter {
  return { inThinkBlock: false, buffer: '' }
}

/**
 * Process a raw token through the think-block filter.
 * Returns the text that should be forwarded to the onToken callback
 * (may be empty if the token is inside a <think> block or is a tag fragment).
 */
function processToken(filter: ThinkFilter, raw: string): string {
  // Append the new raw content to any pending buffer
  filter.buffer += raw
  let output = ''

  // Process the buffer character-by-character is expensive for long text.
  // Instead we use a state machine with indexOf for common cases.
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (filter.inThinkBlock) {
      // Looking for the end of the think block
      const endIdx = filter.buffer.indexOf('</think>')
      if (endIdx === -1) {
        // The entire buffer is inside a think block — discard it,
        // but keep the last 7 chars in case '</think>' spans two chunks
        filter.buffer =
          filter.buffer.length >= 7 ? filter.buffer.slice(-7) : filter.buffer
        break
      }
      // Found end tag — skip everything including the end tag
      filter.buffer = filter.buffer.slice(endIdx + '</think>'.length)
      filter.inThinkBlock = false
    } else {
      // Looking for the start of a think block
      const startIdx = filter.buffer.indexOf('<think>')
      if (startIdx === -1) {
        // No think block start — check if the tail looks like a partial tag
        // (e.g., buffer ends with "<thi" — could be the start of "<think>")
        const partialStart = findPartialTagStart(filter.buffer, '<think>')
        if (partialStart !== -1) {
          // Emit everything before the potential partial tag, buffer the rest
          output += filter.buffer.slice(0, partialStart)
          filter.buffer = filter.buffer.slice(partialStart)
        } else {
          // Safe to emit everything
          output += filter.buffer
          filter.buffer = ''
        }
        break
      }
      // Emit text before the think block
      output += filter.buffer.slice(0, startIdx)
      filter.buffer = filter.buffer.slice(startIdx + '<think>'.length)
      filter.inThinkBlock = true
    }
  }

  return output
}

/**
 * Find the start index of a potential partial tag at the end of text.
 * Returns -1 if no partial tag found.
 *
 * Example: text = "hello <thi", tag = "<think>" → returns 6
 * Example: text = "hello world", tag = "<think>" → returns -1
 */
function findPartialTagStart(text: string, tag: string): number {
  // Check if the end of text is a prefix of the tag
  for (let len = Math.min(tag.length - 1, text.length); len > 0; len--) {
    if (text.endsWith(tag.slice(0, len))) {
      return text.length - len
    }
  }
  return -1
}

/**
 * Stream a RAG-augmented answer for the user's question.
 *
 * 1. Queries ChromaDB for relevant chunks (embedding + similarity search)
 * 2. Builds a context-augmented prompt for the LLM
 * 3. Streams the LLM response token-by-token via onToken callback
 *    (think-block tokens from qwen3-vl:8b are filtered out)
 * 4. Returns deduplicated source references after streaming completes
 *
 * This is the public API consumed by chat-screen.tsx.
 */
export async function askStream(
  question: string,
  onTextPart: OnTextPart,
  signal?: AbortSignal
): Promise<{ sources: SourceRef[] }> {
  // ── Step 1: Retrieve relevant chunks ──────────────────────────────────────
  const chunks = await queryChunks(question)

  // ── Step 2: Build prompt ────────────────────────────────────────────────
  const context = buildContextBlock(chunks)
  const userContent = context
    ? `Context:\n${context}\n\nQuestion: ${question}`
    : `Question: ${question}`

  // ── Step 3: Stream LLM response ─────────────────────────────────────────
  const result = streamText({
    model: chatModel,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent }
    ],
    abortSignal: signal
  })

  // ── Step 4: Consume the text stream, filtering think blocks ───────────────
  const filter = createThinkFilter()

  for await (const textPart of result.textStream) {
    if (signal?.aborted) break
    const filtered = processToken(filter, textPart)
    if (filtered) {
      onTextPart(filtered)
    }
  }

  // Flush any remaining buffered text (non-think content)
  if (filter.buffer && !filter.inThinkBlock) {
    onTextPart(filter.buffer)
    filter.buffer = ''
  }

  // ── Step 5: Return source references ─────────────────────────────────────
  return { sources: extractSources(chunks) }
}
