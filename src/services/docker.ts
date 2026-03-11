import { spawn } from 'bun'
import { RAG_CONFIG } from '@/rag/config'

export const CHROMA_STATUS = {
  RUNNING: 'running',
  STOPPED: 'stopped',
  STARTING: 'starting'
} as const

export type ChromaStatus = (typeof CHROMA_STATUS)[keyof typeof CHROMA_STATUS]

/**
 * Checks ChromaDB reachability via its heartbeat endpoint.
 * Returns "running" if reachable, "stopped" otherwise.
 */
export async function checkChromaStatus(): Promise<ChromaStatus> {
  try {
    const url = `${RAG_CONFIG.chroma.url}/api/v2/heartbeat`
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) })
    if (res.ok) return 'running'
    return 'stopped'
  } catch {
    return 'stopped'
  }
}

export interface DockerLog {
  id: number
  line: string
  isError: boolean
}

let _nextLogId = 0
const nextLogId = () => ++_nextLogId

/**
 * Runs `docker compose up -d` in the project root.
 * Calls `onLog` for each line of output from the process.
 * Resolves when the process exits successfully, rejects on non-zero exit.
 */
export async function startDockerCompose(
  onLog: (entry: DockerLog) => void
): Promise<void> {
  // Detect project root (where docker-compose.yml lives)
  const cwd = import.meta.dir.replace(/\/src\/services$/, '')

  const proc = spawn(['docker', 'compose', 'up', '-d'], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe'
  })

  // Stream stdout
  const readStream = async (
    stream: ReadableStream<Uint8Array>,
    isError: boolean
  ) => {
    const decoder = new TextDecoder()
    const reader = stream.getReader()
    let buffer = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (line.trim()) onLog({ id: nextLogId(), line, isError })
      }
    }
    if (buffer.trim()) onLog({ id: nextLogId(), line: buffer, isError })
  }

  await Promise.all([
    readStream(proc.stdout, false),
    readStream(proc.stderr, true)
  ])

  const exitCode = await proc.exited
  if (exitCode !== 0) {
    throw new Error(`docker compose exited with code ${exitCode}`)
  }
}

/**
 * Runs `docker compose down` in the project root.
 * Waits for completion — best called from a synchronous exit handler via
 * a blocking approach (or just fire-and-forget from process.on('exit')).
 */
export async function stopDockerCompose(): Promise<void> {
  const cwd = import.meta.dir.replace(/\/src\/services$/, '')

  const proc = spawn(['docker', 'compose', 'down'], {
    cwd,
    stdout: 'ignore',
    stderr: 'ignore'
  })

  await proc.exited
}

/**
 * Streams live logs from the chromadb service via `docker compose logs -f chromadb`.
 * Calls `onLog` for every line received.
 * Pass an AbortSignal to stop streaming (e.g. when the user leaves the screen).
 */
export async function streamDockerLogs(
  onLog: (entry: DockerLog) => void,
  signal: AbortSignal
): Promise<void> {
  const cwd = import.meta.dir.replace(/\/src\/services$/, '')

  const proc = spawn(
    ['docker', 'compose', 'logs', '-f', '--tail=200', 'chromadb'],
    {
      cwd,
      stdout: 'pipe',
      stderr: 'pipe'
    }
  )

  // Kill the child process when the caller aborts
  signal.addEventListener('abort', () => {
    proc.kill()
  })

  const readStream = async (
    stream: ReadableStream<Uint8Array>,
    isError: boolean
  ) => {
    const decoder = new TextDecoder()
    const reader = stream.getReader()
    let buffer = ''
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (line.trim()) onLog({ id: nextLogId(), line, isError })
        }
      }
    } catch {
      // stream closed by abort — expected
    }
  }

  await Promise.all([
    readStream(proc.stdout, false),
    readStream(proc.stderr, true)
  ])
}
