import { OllamaEmbeddings } from '@langchain/ollama'
import { RAG_CONFIG } from './config'

let _embeddings: OllamaEmbeddings | null = null

export function getEmbeddings(): OllamaEmbeddings {
  if (_embeddings === null) {
    _embeddings = new OllamaEmbeddings({
      model: RAG_CONFIG.ollama.embeddingModel,
      baseUrl: RAG_CONFIG.ollama.baseUrl
    })
  }
  return _embeddings
}
