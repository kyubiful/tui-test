import type { Chroma } from '@langchain/community/vectorstores/chroma'
import { RAG_CONFIG } from './config'
import { getVectorStore } from './vectorstore'

// Use ReturnType to avoid import path fragility for VectorStoreRetriever<Chroma>
export type ChromaRetriever = ReturnType<Chroma['asRetriever']>

export async function getRetriever(): Promise<ChromaRetriever> {
  const store = await getVectorStore()
  return store.asRetriever({ k: RAG_CONFIG.ingest.topK })
}
