/**
 * Core environment configuration singleton.
 *
 * Reads and validates all required DIVER_* environment variables once.
 * Throws immediately if any variable is missing or empty, so the app
 * fails fast at startup rather than at runtime deep in the pipeline.
 */

const ENV_KEYS = {
  OLLAMA_URL: 'DIVER_OLLAMA_URL',
  LLM_MODEL: 'DIVER_LLM_MODEL',
  EMBEDDING_MODEL: 'DIVER_EMBEDDING_MODEL',
  CHROMA_URL: 'DIVER_CHROMA_URL',
  CHROMA_COLLECTION: 'DIVER_CHROMA_COLLECTION',
  DOCS_DIR: 'DIVER_DOCS_DIR'
} as const

interface EnvConfig {
  ollamaUrl: string
  llmModel: string
  embeddingModel: string
  chromaUrl: string
  chromaCollection: string
  docsDir: string
}

function readEnvVar(key: string): string {
  const value = process.env[key]
  if (!value || value.trim() === '') {
    throw new Error(
      `Missing required environment variable: ${key}. ` +
        'Make sure your .env file exists and contains all required variables. ' +
        'See .env.example for reference.'
    )
  }
  return value.trim()
}

function loadConfig(): EnvConfig {
  return {
    ollamaUrl: readEnvVar(ENV_KEYS.OLLAMA_URL),
    llmModel: readEnvVar(ENV_KEYS.LLM_MODEL),
    embeddingModel: readEnvVar(ENV_KEYS.EMBEDDING_MODEL),
    chromaUrl: readEnvVar(ENV_KEYS.CHROMA_URL),
    chromaCollection: readEnvVar(ENV_KEYS.CHROMA_COLLECTION),
    docsDir: readEnvVar(ENV_KEYS.DOCS_DIR)
  }
}

let _instance: EnvConfig | null = null

/**
 * Returns the validated environment configuration.
 * Loads and validates on first call, then caches the result.
 */
export function getEnvConfig(): EnvConfig {
  if (!_instance) {
    _instance = loadConfig()
  }
  return _instance
}

export type { EnvConfig }
