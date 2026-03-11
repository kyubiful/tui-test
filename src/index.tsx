import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import { HomeScreen } from './pages/home-screen'

const renderer = await createCliRenderer({ exitOnCtrlC: false, useMouse: true })
createRoot(renderer).render(<HomeScreen />)
