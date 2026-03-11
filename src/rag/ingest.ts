import { readFile as fsReadFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { Glob } from 'bun'
import { splitRecursive } from './chunker'
import { RAG_CONFIG } from './config'
import { embedTexts } from './embeddings'
import {
  addChunks,
  type ChunkMetadata,
  deleteAllCollections,
  resetVectorStore
} from './vectorstore'

export const INGEST_STEPS = {
  READING: 'reading',
  SPLITTING: 'splitting',
  EMBEDDING: 'embedding',
  SAVING: 'saving',
  DONE: 'done'
} as const

export type IngestStep = (typeof INGEST_STEPS)[keyof typeof INGEST_STEPS]

/** Raw content read from a single file */
type FileContent = {
  /** Absolute path to the file */
  path: string
  /** Extracted plain text */
  text: string
  /** Number of pages (PDF only) */
  numpages?: number
}

/** A text chunk paired with its metadata, produced during the split step */
type ChunkWithMeta = {
  text: string
  metadata: ChunkMetadata
}

/**
 * Read a file's text content.
 * PDFs are extracted via pdf-parse-new (drop-in replacement for pdf-parse).
 * .txt and .md files are read as UTF-8 strings directly via Node.js fs.
 */
async function readFile(filePath: string): Promise<FileContent> {
  const ext = extname(filePath).toLowerCase()

  if (ext === '.pdf') {
    const pdfParse = (await import('pdf-parse-new')).default
    const buffer = await fsReadFile(filePath)
    const data = await pdfParse(buffer)
    return {
      path: filePath,
      text: data.text as string,
      numpages: data.numpages as number
    }
  }

  // .txt and .md — read as UTF-8 via Node.js fs
  const buffer = await fsReadFile(filePath)
  return { path: filePath, text: buffer.toString('utf-8') }
}

/**
 * Normalize text: collapse multiple spaces/tabs, normalize Windows line endings.
 * Preserves paragraph breaks (double newlines).
 */
function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, '\n') // normalize CRLF → LF
    .replace(/\r/g, '\n') // normalize CR → LF
    .replace(/[ \t]+/g, ' ') // collapse multiple spaces/tabs to one
    .trim()
}

/**
 * Generate a deterministic chunk ID from source filename and chunk index.
 * Format: "filename-chunkIndex" (e.g., "manual.pdf-3")
 */
function chunkId(source: string, index: number): string {
  return `${source}-${index}`
}

/**
 * Main ingestion pipeline.
 *
 * Discovers files in RAG_CONFIG.ingest.docs.dir, reads their content,
 * splits into chunks, generates embeddings via Vercel AI SDK, and stores
 * everything in ChromaDB. Calls onStep at each pipeline stage so the
 * ingest-screen.tsx can show real-time progress.
 *
 * Contract (unchanged from original): runIngest(onStep) → Promise<void>
 * onStep values: 'reading' | 'splitting' | 'embedding' | 'saving' | 'done'
 */
export async function runIngest(
  onStep: (step: IngestStep) => void,
  signal?: AbortSignal
): Promise<void> {
  try {
    // ── Step 1: Discover and read files ──────────────────────────────────────
    onStep(INGEST_STEPS.READING)

    const glob = new Glob('**/*.{pdf,txt,md}')
    const filePaths: string[] = []
    for await (const file of glob.scan({
      cwd: RAG_CONFIG.ingest.docs.dir,
      absolute: true
    })) {
      filePaths.push(file)
    }

    const files: FileContent[] = []
    for (const fp of filePaths) {
      signal?.throwIfAborted()
      files.push(await readFile(fp))
    }

    // ── Step 2: Split into chunks ─────────────────────────────────────────────
    signal?.throwIfAborted()
    onStep(INGEST_STEPS.SPLITTING)

    const now = new Date().toISOString()
    const allChunks: ChunkWithMeta[] = []

    for (const file of files) {
      const normalized = normalizeText(file.text)
      if (!normalized) continue

      const source = basename(file.path)
      const chunks = splitRecursive(normalized, {
        chunkSize: RAG_CONFIG.ingest.chunkSize,
        chunkOverlap: RAG_CONFIG.ingest.chunkOverlap
      })

      for (const chunk of chunks) {
        const metadata: ChunkMetadata = {
          source,
          chunkIndex: chunk.index,
          lineStart: chunk.lineStart,
          createdAt: now
        }
        // Only add page for PDFs; pdf-parse doesn't give per-chunk pages
        if (file.numpages !== undefined) {
          metadata.page = 1
        }

        allChunks.push({ text: chunk.text, metadata })
      }
    }

    // ── Step 3: Generate embeddings ──────────────────────────────────────────
    signal?.throwIfAborted()
    onStep(INGEST_STEPS.EMBEDDING)

    const texts = allChunks.map((c) => c.text)
    const embeddings = await embedTexts(texts, signal)

    // ── Step 4: Delete old collection and save new chunks ────────────────────
    signal?.throwIfAborted()
    onStep(INGEST_STEPS.SAVING)

    await deleteAllCollections(signal)

    await addChunks({
      ids: allChunks.map((c, i) => chunkId(c.metadata.source, i)),
      documents: texts,
      embeddings,
      metadatas: allChunks.map((c) => c.metadata)
    })

    // Reset singleton so next query uses the fresh collection
    resetVectorStore()

    // ── Step 5: Done ─────────────────────────────────────────────────────────
    signal?.throwIfAborted()
    onStep(INGEST_STEPS.DONE)
  } catch (err) {
    // Re-throw — ingest-screen.tsx catches and displays the error message
    throw err instanceof Error ? err : new Error(String(err))
  }
}
