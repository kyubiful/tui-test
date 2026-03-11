import { LeftAccent } from '@/components/left-accent'
import type { SourceRef } from '@/rag/query'
import { theme } from '@/theme'

const MESSAGE_ROLE = {
  USER: 'user',
  ASSISTANT: 'assistant'
} as const

export type MessageRole = (typeof MESSAGE_ROLE)[keyof typeof MESSAGE_ROLE]

interface MessageBubbleProps {
  role: MessageRole
  content: string
  sources?: SourceRef[]
}

function formatSource(ref: SourceRef): string {
  if (ref.page != null) return `${ref.source} (pág. ${ref.page})`
  if (ref.lineStart != null) return `${ref.source}:${ref.lineStart}`
  return ref.source
}

/**
 * MessageBubble
 *
 * Renderiza un mensaje del chat con el estilo correcto según el rol.
 * - "user":      fondo mantle, acento rojo (Catppuccin Red)
 * - "assistant": sin fondo especial, texto normal + fuentes opcionales debajo
 */
export function MessageBubble({ role, content, sources }: MessageBubbleProps) {
  if (role === 'user') {
    return (
      <box
        flexDirection="row"
        backgroundColor={theme.mantle}
        marginTop={1}
        paddingLeft={1}
        paddingRight={1}
        paddingTop={1}
        paddingBottom={1}
      >
        <LeftAccent color={theme.userAccent} />

        <box width={1}>
          <text> </text>
        </box>

        <box flexGrow={1}>
          <text fg={theme.text}>{content}</text>
        </box>
      </box>
    )
  }

  return (
    <box flexDirection="column" paddingLeft={1} paddingRight={1} paddingTop={1}>
      <text fg={theme.subtext1}>{content}</text>
      {sources != null && sources.length > 0 ? (
        <box flexDirection="column" marginTop={1}>
          <text fg={theme.overlay1}>📄 Fuentes:</text>
          {sources.map((ref) => (
            <text key={formatSource(ref)} fg={theme.overlay0}>
              {'  '}
              {formatSource(ref)}
            </text>
          ))}
        </box>
      ) : null}
    </box>
  )
}
