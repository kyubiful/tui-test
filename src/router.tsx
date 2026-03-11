import { useState } from 'react'
import { ChatScreen } from './pages/chat-screen'
import { DockerLogsScreen } from './pages/docker-logs-screen'
import { HomeScreen } from './pages/home-screen'
import { IngestScreen } from './pages/ingest-screen'

const SCREEN = {
  HOME: 'home',
  INGEST: 'ingest',
  CHAT: 'chat',
  DOCKER_LOGS: 'docker-logs'
} as const

export type Screen = (typeof SCREEN)[keyof typeof SCREEN]

export function Router() {
  const [screen, setScreen] = useState<Screen>(SCREEN.HOME)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const goHome = () => setScreen(SCREEN.HOME)

  if (screen === SCREEN.INGEST) return <IngestScreen onDone={goHome} />
  if (screen === SCREEN.CHAT) return <ChatScreen onExit={goHome} />
  if (screen === SCREEN.DOCKER_LOGS)
    return <DockerLogsScreen onExit={goHome} />

  return (
    <HomeScreen
      selectedIndex={selectedIndex}
      onSelectedChange={setSelectedIndex}
      onNavigate={setScreen}
    />
  )
}
