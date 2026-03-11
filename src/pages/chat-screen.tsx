import type { TextareaRenderable } from '@opentui/core'
import { useKeyboard, useRenderer } from '@opentui/react'
import { useRef, useState } from 'react'
import { Composer } from '../components/composer'
import { MessageBubble } from '../components/message-bubble'
import { StatusBar } from '../components/status-bar'
import { ThinkingIndicator } from '../components/thinking-indicator'
import { askStream, type SourceRef } from '../rag/query'
import { theme } from '../theme'

type MessageRole = 'user' | 'assistant'

type Message = {
  id: number
  role: MessageRole
  content: string
  sources?: SourceRef[]
}

let _nextMsgId = 0
const nextMsgId = () => ++_nextMsgId

const INITIAL_MESSAGES: Message[] = [
  {
    id: nextMsgId(),
    role: 'assistant',
    content: 'Hola! Pregúntame cualquier cosa y la buscaré en la documentación.'
  }
]

/** Interfaz mínima para métodos opcionales del textarea que no están en el tipo público */
interface TextareaInternals {
  setContent?: (text: string) => void
  setText?: (text: string) => void
  plainText?: string
  cursorOffset?: number
  requestRender?: () => void
}

function clearTextarea(textarea: TextareaRenderable) {
  const internals = textarea as TextareaRenderable & TextareaInternals

  if (typeof internals.setContent === 'function') {
    internals.setContent('')
  } else if (typeof internals.setText === 'function') {
    internals.setText('')
  } else {
    try {
      internals.plainText = ''
    } catch {
      // noop
    }
  }

  try {
    if ('cursorOffset' in internals) {
      internals.cursorOffset = 0
    }
  } catch {
    // noop
  }

  if (typeof internals.requestRender === 'function') {
    internals.requestRender()
  }

  textarea.focus?.()
}

export function ChatScreen({ onExit }: { onExit: () => void }) {
  const renderer = useRenderer()
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
  const [isThinking, setIsThinking] = useState(false)
  const [isWaitingFirstToken, setIsWaitingFirstToken] = useState(false)
  const [copiedFeedback, setCopiedFeedback] = useState(false)

  const textareaRef = useRef<TextareaRenderable | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const submit = () => {
    if (isThinking) return

    const value = (textareaRef.current?.plainText ?? '')
      .replace(/\r\n/g, '\n')
      .replace(/\n+$/, '')
      .trim()

    if (!value) return

    if (value.toLowerCase() === 'exit') {
      onExit()
      return
    }

    // Limpiamos en el siguiente tick para que el textarea haya procesado
    // el \n del Enter antes de que lo borremos.
    setTimeout(() => {
      const textarea = textareaRef.current
      if (textarea) clearTextarea(textarea)
    }, 0)

    setMessages((prev) => [
      ...prev,
      { id: nextMsgId(), role: 'user', content: value }
    ])
    setIsThinking(true)
    setIsWaitingFirstToken(true)

    const controller = new AbortController()
    abortRef.current = controller

    // No añadimos el mensaje assistant vacío hasta que llegue el primer token
    askStream(
      value,
      (textPart) => {
        setIsWaitingFirstToken(false)
        setMessages((prev) => {
          const next = [...prev]
          const last = next[next.length - 1]
          // Si aún no hay mensaje assistant (primer token), crearlo
          if (last?.role !== 'assistant') {
            return [...next, { id: nextMsgId(), role: 'assistant' as const, content: textPart }]
          }
          next[next.length - 1] = { ...last, content: last.content + textPart }
          return next
        })
      },
      controller.signal
    )
      .then(({ sources }) => {
        if (sources.length > 0) {
          setMessages((prev) => {
            const next = [...prev]
            const last = next[next.length - 1]
            if (last?.role === 'assistant') {
              next[next.length - 1] = { ...last, sources }
            }
            return next
          })
        }
      })
      .catch((err: unknown) => {
        setIsWaitingFirstToken(false)
        const msg = err instanceof Error ? err.message : 'Error desconocido'
        setMessages((prev) => {
          const next = [...prev]
          const last = next[next.length - 1]
          const errorContent = `⚠️  Error al consultar el RAG: ${msg}\n\nVerifica que Ollama y ChromaDB estén corriendo.`
          // Si ya existe un mensaje assistant con contenido parcial, añadir el error
          if (last?.role === 'assistant') {
            next[next.length - 1] = {
              ...last,
              content: last.content
                ? `${last.content}\n\n⚠️ Error: ${msg}`
                : errorContent
            }
            return next
          }
          // Si nunca llegó un token, crear el mensaje de error
          return [...next, { id: nextMsgId(), role: 'assistant' as const, content: errorContent }]
        })
      })
      .finally(() => {
        abortRef.current = null
        setIsThinking(false)
        textareaRef.current?.focus?.()
      })
  }

  useKeyboard((key) => {
    if (key.ctrl && key.name === 'c') {
      if (renderer.hasSelection) {
        const text = renderer.getSelection()?.getSelectedText() ?? ''
        // ClipboardTarget.Clipboard = 0 (default)
        renderer.copyToClipboardOSC52(text)
        renderer.clearSelection()
        setCopiedFeedback(true)
        setTimeout(() => setCopiedFeedback(false), 1500)
      } else {
        process.exit(0)
      }
      return
    }

    if (key.name === 'escape') {
      // Si hay un stream activo, abortarlo antes de salir
      abortRef.current?.abort()
      onExit()
      return
    }

    if (!isThinking && (key.name === 'return' || key.name === 'enter')) {
      submit()
    }
  })

  return (
    <box flexGrow={1} flexDirection="column" backgroundColor={theme.base}>
      {/* Mensajes */}
      <scrollbox flexGrow={1} stickyScroll stickyStart="bottom">
        <box flexDirection="column" paddingLeft={1} paddingRight={1}>
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              role={message.role}
              content={message.content}
              sources={message.sources}
            />
          ))}

          {/* Loader — visible entre el envío del usuario y el primer token */}
          {isWaitingFirstToken ? <ThinkingIndicator /> : null}
        </box>
      </scrollbox>

      {/* Input */}
      <Composer textareaRef={textareaRef} isThinking={isThinking} />

      {/* Hints */}
      <StatusBar
        hint={
          copiedFeedback
            ? '✓ Copiado al portapapeles'
            : 'Arrastra para seleccionar  Ctrl+C copiar/salir  Enter enviar  Esc volver al menú'
        }
      />
    </box>
  )
}
