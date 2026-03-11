import { useEffect, useState } from 'react'
import { theme } from '@/theme'

const ANIMATION_FRAMES = [
  '⠋',
  '⠙',
  '⠹',
  '⠸',
  '⠼',
  '⠴',
  '⠦',
  '⠧',
  '⠇',
  '⠏'
] as const
const FRAME_INTERVAL_MS = 100

/**
 * ThinkingIndicator
 *
 * Animación compacta tipo spinner braille que se muestra debajo del
 * composer mientras se espera la respuesta del LLM.
 */
export function ThinkingIndicator() {
  const [frameIndex, setFrameIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % ANIMATION_FRAMES.length)
    }, FRAME_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [])

  return (
    <box paddingLeft={1} paddingRight={1} paddingTop={1} height={2}>
      <text fg={theme.mauve}>
        {ANIMATION_FRAMES[frameIndex] ?? '⠋'} Pensando...
      </text>
    </box>
  )
}
