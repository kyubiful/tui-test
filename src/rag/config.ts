// RAG_CONFIG — nested const as const (readonly inferred)
// Shape MUST match docker.ts:12 which accesses RAG_CONFIG.chroma.url
export const RAG_CONFIG = {
  ollama: {
    baseUrl: process.env.DIVER_OLLAMA_URL ?? 'http://localhost:11434',
    llmModel: process.env.DIVER_LLM_MODEL ?? 'qwen3-vl:8b',
    embeddingModel: process.env.DIVER_EMBEDDING_MODEL ?? 'qwen3-embedding:8b'
  },
  chroma: {
    url: process.env.DIVER_CHROMA_URL ?? 'http://localhost:8000',
    collection: process.env.DIVER_CHROMA_COLLECTION ?? 'docs'
  },
  ingest: {
    docs: {
      dir: process.env.DIVER_DOCS_DIR ?? './docs',
      extensions: ['pdf', 'txt', 'md']
    },
    chunkSize: 500,
    chunkOverlap: 100,
    topK: 4,
    /** Max cosine distance allowed (0 = identical, 2 = opposite). Lower = stricter. */
    maxDistance: 1.2
  }
} as const

// SourceRef declared as ambient global so chat-screen.tsx can use it without import
declare global {
  type SourceRef = {
    source: string
    lineStart?: number
    page?: number
  }
}
