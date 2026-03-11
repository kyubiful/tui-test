import { ChromaClient } from 'chromadb'
import { RAG_CONFIG } from './config'

/**
 * Singleton ChromaDB client.
 * Derives host/port/ssl from RAG_CONFIG.chroma.url — no hardcoded values.
 */
function createClient(): ChromaClient {
  const url = new URL(RAG_CONFIG.chroma.url)
  return new ChromaClient({
    host: url.hostname,
    port: Number(url.port) || (url.protocol === 'https:' ? 443 : 8000),
    ssl: url.protocol === 'https:',
    database: 'default_database'
  })
}

export const chromaClient = createClient()
