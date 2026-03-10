import { TextLoader } from '@langchain/classic/document_loaders/fs/text'
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf'
import { Chroma } from '@langchain/community/vectorstores/chroma'
import type { Document } from '@langchain/core/documents'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { Glob } from 'bun'
import { RAG_CONFIG } from './config'
import { getEmbeddings } from './embeddings'
import { resetVectorStore } from './vectorstore'

/**
 * Deletes ALL collections in ChromaDB before re-ingesting.
 * This guarantees no dimension mismatch from stale collections
 * created with a different embedding model.
 */
async function deleteAllCollections(chromaUrl: string): Promise<void> {
  const base = `${chromaUrl}/api/v2/tenants/default_tenant/databases/default_database`

  const listRes = await fetch(`${base}/collections`)
  if (!listRes.ok) {
    throw new Error(
      `Failed to list ChromaDB collections: ${listRes.status} ${listRes.statusText}`
    )
  }

  const collections = (await listRes.json()) as { id: string; name: string }[]

  for (const col of collections) {
    const delRes = await fetch(`${base}/collections/${col.id}`, {
      method: 'DELETE'
    })
    if (!delRes.ok && delRes.status !== 404) {
      throw new Error(
        `Failed to delete ChromaDB collection "${col.name}" (${col.id}): ${delRes.status} ${delRes.statusText}`
      )
    }
  }
}

export const INGEST_STEPS = {
  READING: 'reading',
  SPLITTING: 'splitting',
  EMBEDDING: 'embedding',
  SAVING: 'saving',
  DONE: 'done'
} as const

export type IngestStep = (typeof INGEST_STEPS)[keyof typeof INGEST_STEPS]

export async function runIngest(
  onStep: (step: IngestStep) => void
): Promise<void> {
  // Step 1: Discover files
  onStep(INGEST_STEPS.READING)

  const glob = new Glob('**/*.{pdf,txt,md}')
  const filePaths: string[] = []
  for await (const file of glob.scan({
    cwd: RAG_CONFIG.ingest.docsDir,
    absolute: true
  })) {
    filePaths.push(file)
  }

  // Load each file with the appropriate loader
  const docs: Document[] = []
  for (const filePath of filePaths) {
    let loaded: Document[]
    if (filePath.endsWith('.pdf')) {
      const loader = new PDFLoader(filePath)
      loaded = await loader.load()
    } else {
      // .txt and .md
      const loader = new TextLoader(filePath)
      loaded = await loader.load()
    }
    docs.push(...loaded)
  }

  // Step 2: Split into chunks
  onStep(INGEST_STEPS.SPLITTING)

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: RAG_CONFIG.ingest.chunkSize,
    chunkOverlap: RAG_CONFIG.ingest.chunkOverlap
  })
  const chunks = await splitter.splitDocuments(docs)

  // Step 3: Signal embedding is about to happen
  onStep(INGEST_STEPS.EMBEDDING)

  // Step 4: Save to ChromaDB — delete collection first to avoid dimension mismatch
  onStep(INGEST_STEPS.SAVING)

  await deleteAllCollections(RAG_CONFIG.chroma.url)

  await Chroma.fromDocuments(chunks, getEmbeddings(), {
    collectionName: RAG_CONFIG.chroma.collection,
    url: RAG_CONFIG.chroma.url
  })

  // Reset the vectorstore singleton so next query uses the fresh collection
  resetVectorStore()

  // Step 5: Done
  onStep(INGEST_STEPS.DONE)
}
