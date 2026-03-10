import { useKeyboard } from '@opentui/react'
import { useEffect, useRef, useState } from 'react'
import { StatusBar } from '../components/status-bar'
import { type DockerLog, streamDockerLogs } from '../services/docker'
import { theme } from '../theme'

const MAX_LINES = 200

export function DockerLogsScreen({ onExit }: { onExit: () => void }) {
  const [logs, setLogs] = useState<DockerLog[]>([])
  const [streaming, setStreaming] = useState(true)
  const onExitRef = useRef(onExit)
  onExitRef.current = onExit

  useEffect(() => {
    const controller = new AbortController()

    streamDockerLogs((entry) => {
      setLogs((prev) => {
        const next = [...prev, entry]
        return next.length > MAX_LINES ? next.slice(-MAX_LINES) : next
      })
    }, controller.signal).finally(() => {
      setStreaming(false)
    })

    return () => {
      controller.abort()
    }
  }, [])

  useKeyboard((key) => {
    if (key.ctrl && key.name === 'c') process.exit(0)
    if (key.name === 'escape' || key.name === 'q') {
      onExitRef.current()
    }
  })

  const hint = streaming
    ? 'Esc / q  volver al menú  ·  logs en vivo'
    : 'Esc / q  volver al menú  ·  stream finalizado'

  return (
    <box flexDirection="column" flexGrow={1} backgroundColor={theme.base}>
      {/* ── Header bar ──────────────────────────────────────────────────────── */}
      <box
        flexDirection="row"
        alignItems="center"
        paddingLeft={2}
        paddingRight={2}
        paddingTop={0}
        paddingBottom={0}
        backgroundColor={theme.mantle}
      >
        <text fg={theme.mauve}>ChromaDB</text>
        <text fg={theme.surface2}>{' / '}</text>
        <text fg={theme.text}>logs</text>
        <text fg={theme.surface1}>{'  │  '}</text>
        <text fg={streaming ? theme.green : theme.overlay1}>
          {streaming ? '●' : '○'}
        </text>
        <text fg={streaming ? theme.green : theme.overlay1}>
          {streaming ? ' en vivo' : ' detenido'}
        </text>
      </box>

      {/* ── Log lines — top to bottom ────────────────────────────────────────── */}
      <box
        flexDirection="column"
        flexGrow={1}
        paddingLeft={1}
        paddingRight={1}
        paddingTop={1}
        paddingBottom={0}
        justifyContent="flex-start"
      >
        {logs.length === 0 ? (
          <box paddingTop={2} alignItems="center" justifyContent="center">
            <text fg={theme.overlay0}>
              {streaming
                ? 'Esperando logs...'
                : 'Sin logs. ¿Está ChromaDB corriendo?'}
            </text>
          </box>
        ) : (
          logs.map((entry) => (
            <text
              key={entry.id}
              fg={entry.isError ? theme.peach : theme.subtext1}
            >
              {entry.line}
            </text>
          ))
        )}
      </box>

      {/* ── Status bar ──────────────────────────────────────────────────────── */}
      <StatusBar hint={hint} />
    </box>
  )
}
