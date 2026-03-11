import { createOpenAI } from '@ai-sdk/openai'
import { RAG_CONFIG } from './config'

/**
 * Ollama expone una API compatible con OpenAI en /v1/.
 * Usamos @ai-sdk/openai con baseURL apuntando a Ollama para
 * evitar problemas de compatibilidad de endpoints con ollama-ai-provider-v2
 * (que usa /embed, no disponible en Ollama v0.17.x).
 */
const ollamaOpenAI = createOpenAI({
  baseURL: `${RAG_CONFIG.ollama.baseUrl}/v1`,
  apiKey: 'ollama' // Ollama no requiere API key, pero el provider la exige
})

/** Pre-resolved embedding model instance (usa /v1/embeddings) */
export const embeddingModel = ollamaOpenAI.textEmbeddingModel(
  RAG_CONFIG.ollama.embeddingModel
)

/** Pre-resolved chat/LLM model instance (usa /v1/chat/completions) */
export const chatModel = ollamaOpenAI(RAG_CONFIG.ollama.llmModel)
