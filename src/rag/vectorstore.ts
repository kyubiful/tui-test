import type { Collection, EmbeddingFunction } from 'chromadb'
import { chromaClient } from './chroma-client'
import { RAG_CONFIG } from './config'
import { embedText } from './embeddings'

/**
 * No-op embedding function passed to ChromaDB to suppress the
 * "DefaultEmbeddingFunction not installed" warning. We always provide
 * pre-computed embeddings directly, so this function is never called.
 */
const noopEmbeddingFn: EmbeddingFunction = {
  generate: async (texts: string[]) => texts.map(() => [])
}

/** Metadata shape stored per chunk in ChromaDB */
export type ChunkMetadata = {
  source: string
  chunkIndex: number
  page?: number
  lineStart?: number
  createdAt: string
}

/** A single retrieved chunk with its metadata and distance score */
export type RetrievedChunk = {
  id: string
  document: string
  metadata: ChunkMetadata
  distance: number
}

/** Params for adding chunks to ChromaDB */
export type AddChunksParams = {
  ids: string[]
  documents: string[]
  embeddings: number[][]
  metadatas: ChunkMetadata[]
}

/** Cached collection reference — invalidated by resetVectorStore() */
let _collection: Collection | null = null

/** Get (or create) the ChromaDB collection, using the cached singleton. */
async function getCollection(): Promise<Collection> {
  if (!_collection) {
    _collection = await chromaClient.getOrCreateCollection({
      name: RAG_CONFIG.chroma.collection,
      embeddingFunction: noopEmbeddingFn
    })
  }
  return _collection
}

/**
 * Add pre-embedded chunks to ChromaDB.
 * No-op for empty arrays.
 */
export async function addChunks(params: AddChunksParams): Promise<void> {
  if (params.ids.length === 0) return
  const collection = await getCollection()
  await collection.add({
    ids: params.ids,
    documents: params.documents,
    embeddings: params.embeddings,
    metadatas: params.metadatas.map((m) =>
      Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))
    ) as Record<string, string | number | boolean>[]
  })
}

/**
 * Query ChromaDB for the top-K most relevant chunks to a question.
 * Embeds the question, queries the collection, filters by maxDistance,
 * and returns typed RetrievedChunk[] sorted by distance ascending.
 */
export async function queryChunks(question: string): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedText(question)
  const collection = await getCollection()

  const result = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: RAG_CONFIG.ingest.topK,
    include: ['documents', 'metadatas', 'distances'] as Parameters<
      typeof collection.query
    >[0]['include']
  })

  const ids = result.ids[0] ?? []
  const documents = result.documents?.[0] ?? []
  const metadatas = result.metadatas?.[0] ?? []
  const distances = result.distances?.[0] ?? []

  const chunks: RetrievedChunk[] = []
  for (let i = 0; i < ids.length; i++) {
    const distance = distances[i]
    if (distance == null || distance > RAG_CONFIG.ingest.maxDistance) continue

    const rawMeta = metadatas[i] ?? {}

    chunks.push({
      id: ids[i] ?? '',
      document: documents[i] ?? '',
      metadata: rawMeta as ChunkMetadata,
      distance
    })
  }

  return chunks
}

/**
 * Delete all collections in ChromaDB using the REST API.
 * Uses raw fetch (same pattern as original ingest.ts:16-38) because
 * the TS client's listCollections() return shape is unreliable across versions.
 * Called before re-ingesting to avoid dimension mismatch.
 */
export async function deleteAllCollections(
  signal?: AbortSignal
): Promise<void> {
  const base = `${RAG_CONFIG.chroma.url}/api/v2/tenants/default_tenant/databases/default_database`

  const listRes = await fetch(`${base}/collections`, { signal })
  if (!listRes.ok) {
    throw new Error(
      `Failed to list ChromaDB collections: ${listRes.status} ${listRes.statusText}`
    )
  }

  const collections = (await listRes.json()) as { id: string; name: string }[]

  for (const col of collections) {
    signal?.throwIfAborted()
    const delRes = await fetch(`${base}/collections/${col.name}`, {
      method: 'DELETE',
      signal
    })
    if (!delRes.ok && delRes.status !== 404) {
      throw new Error(
        `Failed to delete ChromaDB collection "${col.name}": ${delRes.status} ${delRes.statusText}`
      )
    }
  }

  _collection = null
}

/**
 * Invalidate the cached collection reference.
 * Called after ingestion so the next query uses the fresh collection.
 */
export function resetVectorStore(): void {
  _collection = null
}
