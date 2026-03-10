import { Chroma } from '@langchain/community/vectorstores/chroma'
import { RAG_CONFIG } from './config'
import { getEmbeddings } from './embeddings'

let _vectorStorePromise: Promise<Chroma> | null = null

export function getVectorStore(): Promise<Chroma> {
  if (_vectorStorePromise === null) {
    _vectorStorePromise = Chroma.fromExistingCollection(getEmbeddings(), {
      collectionName: RAG_CONFIG.chroma.collection,
      url: RAG_CONFIG.chroma.url
    })
  }
  return _vectorStorePromise
}

// Used during ingest to reset the singleton after recreating the collection
export function resetVectorStore(): void {
  _vectorStorePromise = null
}
