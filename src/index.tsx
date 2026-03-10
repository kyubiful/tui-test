import { createCliRenderer } from '@opentui/core'
import { createRoot, useKeyboard } from '@opentui/react'
import { useEffect, useRef, useState } from 'react'
import { StatusBar } from './components/status-bar'
import { ChatScreen } from './pages/chat-screen'
import { DockerLogsScreen } from './pages/docker-logs-screen'
import { IngestScreen } from './pages/ingest-screen'
import {
  type ChromaStatus,
  checkChromaStatus,
  startDockerCompose,
  stopDockerCompose
} from './services/docker'
import { theme } from './theme'

const SCREEN = {
  MENU: 'menu',
  INGEST: 'ingest',
  CHAT: 'chat',
  DOCKER_LOGS: 'docker-logs'
} as const

type Screen = (typeof SCREEN)[keyof typeof SCREEN]

const MENU_ITEMS = [
  {
    label: 'Ingest documents',
    screen: SCREEN.INGEST,
    isChroma: false,
    description: 'Procesa y vectoriza los documentos de ./docs en ChromaDB'
  },
  {
    label: 'Open Chat',
    screen: SCREEN.CHAT,
    isChroma: false,
    description:
      'Chatea con el LLM usando los documentos ingestados como contexto'
  },
  {
    label: 'ChromaDB',
    screen: null,
    isChroma: true,
    description: 'Gestiona el contenedor de ChromaDB'
  }
] as const

const STATUS_POLL_MS = 5000

const CHROMA_COLOR: Record<ChromaStatus, string> = {
  running: theme.green,
  stopped: theme.red,
  starting: theme.yellow
}

const CHROMA_ICON: Record<ChromaStatus, string> = {
  running: '●',
  stopped: '●',
  starting: '◌'
}

const CHROMA_ACTION_HINT: Record<ChromaStatus, string> = {
  running: 'Esp detener · Enter ver logs',
  stopped: 'Esp arrancar · Enter ver logs',
  starting: 'espera...'
}

interface MenuProps {
  selected: number
  chromaStatus: ChromaStatus
  chromaLog: string
}

function Menu({ selected, chromaStatus, chromaLog }: MenuProps) {
  const item = MENU_ITEMS[selected]

  // Línea 1 de la zona de descripción: texto descriptivo del ítem
  const descLine = item?.description ?? ''

  // Línea 2: solo para ChromaDB — hint de acciones o log en curso
  const chromaLine = item?.isChroma
    ? chromaLog !== ''
      ? chromaLog
      : CHROMA_ACTION_HINT[chromaStatus]
    : ''

  return (
    <box flexDirection="column" flexGrow={1} backgroundColor={theme.base}>
      <box
        flexGrow={1}
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
      >
        {/* Title */}
        <ascii-font font="tiny" text="DiverTUI" />

        {/* Separator */}
        <box justifyContent="center" paddingTop={1} paddingBottom={2}>
          <text fg={theme.surface1}>{'─'.repeat(30)}</text>
        </box>

        {/* Menu items — altura fija, nunca cambia */}
        <box flexDirection="column" alignItems="flex-start">
          {MENU_ITEMS.map((menuItem, index) => {
            const isSelected = selected === index
            return (
              <box key={menuItem.label} flexDirection="row" paddingBottom={1}>
                {/* Arrow */}
                <text fg={isSelected ? theme.mauve : theme.overlay1}>
                  {isSelected ? '› ' : '  '}
                </text>

                {/* Label */}
                <text fg={isSelected ? theme.text : theme.subtext0}>
                  {menuItem.label}
                </text>

                {/* ChromaDB status dot */}
                {menuItem.isChroma && (
                  <text fg={CHROMA_COLOR[chromaStatus]}>
                    {'  '}
                    {CHROMA_ICON[chromaStatus]}
                  </text>
                )}
              </box>
            )
          })}
        </box>

        {/* Separador entre menú y descripción */}
        <box justifyContent="center" paddingTop={1} paddingBottom={1}>
          <text fg={theme.surface0}>{'─'.repeat(30)}</text>
        </box>

        {/* Zona de descripción — 2 líneas SIEMPRE reservadas */}
        <box flexDirection="column" alignItems="center" height={2}>
          {/* Línea 1: descripción del ítem */}
          <text fg={theme.overlay1}>{descLine}</text>

          {/* Línea 2: acciones / log ChromaDB (vacío para otros ítems) */}
          <text fg={chromaLog !== '' ? theme.yellow : theme.overlay0}>
            {chromaLine}
          </text>
        </box>
      </box>

      {/* Status bar */}
      <StatusBar hint="↑ ↓ navegar  Enter abrir  Esp toggle ChromaDB  q salir" />
    </box>
  )
}

function App() {
  const [screen, setScreen] = useState<Screen>(SCREEN.MENU)
  const [selected, setSelected] = useState(0)
  const [chromaStatus, setChromaStatus] = useState<ChromaStatus>('stopped')
  const [chromaLog, setChromaLog] = useState('')
  const chromaActionRef = useRef<Promise<void> | null>(null)

  // Poll ChromaDB status continuously
  useEffect(() => {
    let cancelled = false

    const poll = async () => {
      const status = await checkChromaStatus()
      if (!cancelled) setChromaStatus(status)
    }

    poll()
    const interval = setInterval(poll, STATUS_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  // Shutdown ChromaDB when the process exits
  useEffect(() => {
    const shutdown = () => {
      // fire-and-forget — best effort before the process dies
      stopDockerCompose().catch(() => {})
    }
    process.on('exit', shutdown)
    process.on('SIGINT', () => {
      shutdown()
      process.exit(0)
    })
    process.on('SIGTERM', () => {
      shutdown()
      process.exit(0)
    })
    return () => {
      process.off('exit', shutdown)
    }
  }, [])

  const goToMenu = () => {
    setScreen(SCREEN.MENU)
    setSelected(0)
  }

  async function toggleChroma() {
    // Ignore while already in a transition
    if (chromaStatus === 'starting' || chromaActionRef.current) return

    if (chromaStatus === 'running') {
      // Stop
      setChromaStatus('starting') // reuse "starting" colour for "stopping" too
      setChromaLog('Deteniendo ChromaDB...')
      try {
        await stopDockerCompose()
      } catch {
        // ignore
      }
      const status = await checkChromaStatus()
      setChromaStatus(status)
      setChromaLog('')
    } else {
      // Start
      setChromaStatus('starting')
      setChromaLog('Iniciando ChromaDB...')
      try {
        await startDockerCompose((entry) => {
          setChromaLog(entry.line.slice(0, 60))
        })
      } catch {
        // ignore launch errors — status poll will reflect reality
      }
      const status = await checkChromaStatus()
      setChromaStatus(status)
      setChromaLog('')
    }

    chromaActionRef.current = null
  }

  useKeyboard((key) => {
    if (screen !== SCREEN.MENU) return

    if (
      key.name === 'up' ||
      key.name === 'left' ||
      key.name === 'h' ||
      key.name === 'k'
    ) {
      setSelected((prev) => (prev === 0 ? MENU_ITEMS.length - 1 : prev - 1))
    }

    if (
      key.name === 'down' ||
      key.name === 'right' ||
      key.name === 'tab' ||
      key.name === 'j' ||
      key.name === 'l'
    ) {
      setSelected((prev) => (prev === MENU_ITEMS.length - 1 ? 0 : prev + 1))
    }

    if (key.name === 'return' || key.name === 'enter') {
      const item = MENU_ITEMS[selected]
      if (!item) return

      if (item.isChroma) {
        // Enter → go to logs screen
        setScreen(SCREEN.DOCKER_LOGS)
      } else if (item.screen !== null) {
        setScreen(item.screen)
      }
    }

    if (key.name === 'space') {
      // Space → toggle ChromaDB only when the ChromaDB item is selected
      const item = MENU_ITEMS[selected]
      if (item?.isChroma) {
        chromaActionRef.current = toggleChroma()
      }
    }

    if ((key.ctrl && key.name === 'c') || key.name === 'q') {
      stopDockerCompose()
        .catch(() => {})
        .finally(() => process.exit(0))
    }
  })

  if (screen === SCREEN.INGEST) return <IngestScreen onDone={goToMenu} />
  if (screen === SCREEN.CHAT) return <ChatScreen onExit={goToMenu} />
  if (screen === SCREEN.DOCKER_LOGS)
    return <DockerLogsScreen onExit={goToMenu} />

  return (
    <Menu
      selected={selected}
      chromaStatus={chromaStatus}
      chromaLog={chromaLog}
    />
  )
}

const renderer = await createCliRenderer({ exitOnCtrlC: false, useMouse: true })
createRoot(renderer).render(<App />)
