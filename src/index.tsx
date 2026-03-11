import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import { Router } from '@/router'

const renderer = await createCliRenderer({ exitOnCtrlC: false, useMouse: true })
createRoot(renderer).render(<Router />)
