import type { Document } from '@langchain/core/documents'
import { ChatPromptTemplate } from '@langchain/core/prompts'
import { ChatOllama } from '@langchain/ollama'
import { RAG_CONFIG } from './config'
import { getRetriever } from './retriever'

// Regex to strip think tokens emitted by qwen3 reasoning models
const THINK_TOKEN_REGEX = /<think>[\s\S]*?<\/think>/g

const SYSTEM_PROMPT = `Eres un asistente experto de DiverTUI.
Usa únicamente el contexto proporcionado para responder con precisión.
Si no encuentras la respuesta en el contexto, dilo claramente.
Cita las fuentes cuando sea posible.

Contexto:
{context}`

const prompt = ChatPromptTemplate.fromMessages([
  ['system', SYSTEM_PROMPT],
  ['human', '{input}']
])

function formatDocs(docs: Document[]): string {
  return docs.map((d) => d.pageContent).join('\n\n')
}

function extractSources(docs: Document[]): SourceRef[] {
  const seen = new Set<string>()
  const sources: SourceRef[] = []

  for (const doc of docs) {
    const meta = doc.metadata as Record<string, unknown>
    const rawSource = (meta.source as string | undefined) ?? 'unknown'
    // Show only the filename, not the full path
    const source = rawSource.split('/').pop() ?? rawSource
    const loc = meta.loc as { lines?: { from?: number } } | undefined
    const lineStart = loc?.lines?.from
    const page = meta.page as number | undefined

    // Deduplicate: same file + same starting line = same chunk, skip
    const key = `${source}:${lineStart ?? page ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)

    sources.push({ source, lineStart, page })
  }

  return sources
}

export async function askChainStream(
  query: string,
  onToken: (token: string) => void
): Promise<{ sources: SourceRef[] }> {
  // Step 1: retrieve documents (blocking — must complete before streaming)
  const retriever = await getRetriever()
  const docs = await retriever.invoke(query)
  const sources = extractSources(docs)

  // Step 2: build prompt with context already filled in
  const context = formatDocs(docs)
  const messages = await prompt.formatMessages({
    context,
    input: query
  })

  // Step 3: stream directly from the LLM — token by token, no wrappers
  const llm = new ChatOllama({
    model: RAG_CONFIG.ollama.llmModel,
    baseUrl: RAG_CONFIG.ollama.baseUrl,
    think: false
  })

  const stream = await llm.stream(messages)

  for await (const chunk of stream) {
    const text = typeof chunk.content === 'string' ? chunk.content : ''
    if (text.length === 0) continue

    const clean = text.replace(THINK_TOKEN_REGEX, '')
    if (clean.length > 0) {
      onToken(clean)
    }
  }

  return { sources }
}
