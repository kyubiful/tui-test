import { RAG_CONFIG } from './config'

/** Options for the recursive text splitter */
export type ChunkOptions = {
  chunkSize: number
  chunkOverlap: number
}

/** A single text chunk with positional metadata */
export type Chunk = {
  text: string
  /** 0-based index of this chunk within the source document */
  index: number
  /** 1-based line number where this chunk starts in the original text */
  lineStart: number
}

const SEPARATORS = ['\n\n', '\n', '. ', ' '] as const

/**
 * Split text recursively using separator hierarchy.
 * Mirrors LangChain's RecursiveCharacterTextSplitter algorithm:
 * 1. Try splitting on the first separator
 * 2. If any piece > chunkSize, recurse with the next separator
 * 3. Merge small pieces until chunkSize is reached
 * 4. Apply overlap between consecutive chunks
 */
export function splitRecursive(
  text: string,
  opts?: Partial<ChunkOptions>
): Chunk[] {
  if (!text.trim()) return []

  const chunkSize = opts?.chunkSize ?? RAG_CONFIG.ingest.chunkSize
  const chunkOverlap = opts?.chunkOverlap ?? RAG_CONFIG.ingest.chunkOverlap

  const rawChunks = splitWithSeparators(text, chunkSize, 0)
  const filtered = rawChunks.map((c) => c.trim()).filter((c) => c.length > 0)
  return applyOverlapAndIndex(filtered, text, chunkOverlap)
}

function splitWithSeparators(
  text: string,
  maxSize: number,
  sepIdx: number
): string[] {
  if (text.length <= maxSize || sepIdx >= SEPARATORS.length) {
    return [text]
  }

  const sep = SEPARATORS[sepIdx] ?? ' '
  const parts = text.split(sep)
  const merged: string[] = []
  let current = ''

  for (const part of parts) {
    const candidate = current ? `${current}${sep}${part}` : part
    if (candidate.length > maxSize && current) {
      merged.push(current)
      current = part
    } else {
      current = candidate
    }
  }
  if (current) merged.push(current)

  // Recursively split any oversized chunks with the next separator
  const result: string[] = []
  for (const chunk of merged) {
    if (chunk.length > maxSize) {
      result.push(...splitWithSeparators(chunk, maxSize, sepIdx + 1))
    } else {
      result.push(chunk)
    }
  }

  return result
}

function applyOverlapAndIndex(
  rawChunks: string[],
  originalText: string,
  overlap: number
): Chunk[] {
  const chunks: Chunk[] = []
  let searchFrom = 0

  for (let i = 0; i < rawChunks.length; i++) {
    const raw = rawChunks[i]
    if (!raw) continue

    let text = raw

    // Prepend overlap from previous chunk
    if (overlap > 0 && i > 0) {
      const prev = rawChunks[i - 1]
      if (prev && prev.length > overlap) {
        text = `${prev.slice(-overlap)} ${text}`
      }
    }

    // Append overlap from next chunk
    if (overlap > 0 && i < rawChunks.length - 1) {
      const next = rawChunks[i + 1]
      if (next && next.length > overlap) {
        text = `${text} ${next.slice(0, overlap)}`
      }
    }

    // Find position in original text for lineStart calculation
    const searchSlice = raw.slice(0, 40)
    const pos = originalText.indexOf(searchSlice, searchFrom)
    const lineStart =
      pos >= 0 ? originalText.slice(0, pos).split('\n').length : 1
    if (pos >= 0) searchFrom = pos + 1

    chunks.push({ text, index: chunks.length, lineStart })
  }

  return chunks
}
