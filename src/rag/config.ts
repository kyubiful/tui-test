import { getEnvConfig } from '../core/config'

// RAG_CONFIG — nested const built from validated environment variables.
// Shape MUST match docker.ts:12 which accesses RAG_CONFIG.chroma.url
const env = getEnvConfig()

export const RAG_CONFIG = {
  ollama: {
    baseUrl: env.ollamaUrl,
    llmModel: env.llmModel,
    embeddingModel: env.embeddingModel
  },
  chroma: {
    url: env.chromaUrl,
    collection: env.chromaCollection
  },
  ingest: {
    docs: {
      dir: env.docsDir,
      extensions: ['pdf', 'txt', 'md']
    },
    chunkSize: 500,
    chunkOverlap: 100,
    topK: 4,
    /** Max cosine distance allowed (0 = identical, 2 = opposite). Lower = stricter. */
    maxDistance: 1.2
  }
} as const
