import { useKeyboard } from '@opentui/react'
import { useEffect, useRef, useState } from 'react'
import { StatusBar } from '@/components/status-bar'
import type { IngestStep } from '@/rag/ingest'
import { runIngest } from '@/rag/ingest'
import { theme } from '@/theme'

// Mapeamos IngestStep → índice de paso en la lista visual
const STEP_ORDER: IngestStep[] = [
  'reading',
  'splitting',
  'embedding',
  'saving',
  'done'
]

const STEP_LABELS: Record<IngestStep, string> = {
  reading: 'Leyendo documentos',
  splitting: 'Dividiendo en chunks',
  embedding: 'Generando embeddings',
  saving: 'Guardando en ChromaDB',
  done: 'Finalizando'
}

const DOTS_FRAMES = ['   ', '.  ', '.. ', '...'] as const

interface StepIconProps {
  done: boolean
  active: boolean
}

function StepIcon({ done, active }: StepIconProps) {
  if (done) return <text fg={theme.green}>✓</text>
  if (active) return <text fg={theme.yellow}>›</text>
  return <text fg={theme.overlay0}>·</text>
}

export function IngestScreen({ onDone }: { onDone: () => void }) {
  const [currentStep, setCurrentStep] = useState<IngestStep>('reading')
  const [dots, setDots] = useState<string>('   ')
  const [error, setError] = useState<string | null>(null)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  const abortRef = useRef<AbortController | null>(null)

  // Escape siempre disponible: aborta la ingesta si está en curso y sale
  useKeyboard((key) => {
    if (key.name === 'escape' || key.name === 'q') {
      abortRef.current?.abort()
      onDoneRef.current()
      return
    }
    if (key.ctrl && key.name === 'c') {
      process.exit(0)
    }
  })

  // Animación de puntos suspensivos
  useEffect(() => {
    let dotIndex = 0
    const timer = setInterval(() => {
      dotIndex = (dotIndex + 1) % DOTS_FRAMES.length
      const frame = DOTS_FRAMES[dotIndex]
      if (frame !== undefined) setDots(frame)
    }, 250)
    return () => clearInterval(timer)
  }, [])

  // Pipeline de ingesta real
  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    abortRef.current = controller

    runIngest((step) => {
      if (cancelled) return
      setCurrentStep(step)
      setDots('   ')
    }, controller.signal)
      .then(() => {
        if (!cancelled) {
          // Pequeña pausa para que el usuario vea el paso "done"
          setTimeout(() => onDoneRef.current(), 800)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          // No mostrar error si fue cancelado por el usuario
          if (controller.signal.aborted) return
          setError(err instanceof Error ? err.message : String(err))
        }
      })

    return () => {
      cancelled = true
      controller.abort()
      abortRef.current = null
    }
  }, [])

  const currentIndex = STEP_ORDER.indexOf(currentStep)

  if (error) {
    return (
      <box flexDirection="column" flexGrow={1} backgroundColor={theme.base}>
        <box
          flexGrow={1}
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
        >
          <text fg={theme.red}>Error durante la ingesta</text>
          <box paddingTop={1}>
            <text fg={theme.overlay1}>{error}</text>
          </box>
        </box>
        <StatusBar hint="Verifica que Ollama y ChromaDB estén corriendo · Esc para volver" />
      </box>
    )
  }

  return (
    <box flexDirection="column" flexGrow={1} backgroundColor={theme.base}>
      {/* Contenido central */}
      <box
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        flexGrow={1}
      >
        {/* Título */}
        <text fg={theme.mauve}>Ingestando documentos</text>

        {/* Paso actual con dots */}
        <box
          paddingTop={1}
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
        >
          <text fg={theme.text}>{STEP_LABELS[currentStep]}</text>
          <box width={3}>
            <text fg={theme.overlay1}>{dots}</text>
          </box>
        </box>

        {/* Lista de pasos */}
        <box flexDirection="column" paddingTop={2}>
          {STEP_ORDER.map((step, index) => {
            const done = index < currentIndex
            const active = index === currentIndex
            return (
              <box key={step} flexDirection="row" paddingBottom={0}>
                <StepIcon done={done} active={active} />
                <text
                  fg={
                    done ? theme.green : active ? theme.yellow : theme.overlay0
                  }
                >
                  {' '}
                  {STEP_LABELS[step]}
                </text>
              </box>
            )
          })}
        </box>
      </box>

      {/* Status bar */}
      <StatusBar hint="Procesando... Esc para cancelar" />
    </box>
  )
}
