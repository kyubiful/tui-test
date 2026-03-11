import type { TextareaRenderable } from '@opentui/core'
import type { RefObject } from 'react'
import { useEffect } from 'react'
import { LeftAccent } from '@/components/left-accent'
import { theme } from '@/theme'

interface ComposerProps {
  textareaRef: RefObject<TextareaRenderable | null>
  isThinking: boolean
}

/**
 * Composer
 *
 * Área de entrada de texto para el chat. Muestra un placeholder distinto
 * mientras el modelo está "pensando" y gestiona el foco del textarea.
 */
export function Composer({ textareaRef, isThinking }: ComposerProps) {
  useEffect(() => {
    if (!isThinking) {
      textareaRef.current?.focus?.()
    }
  }, [isThinking, textareaRef])

  return (
    <box
      paddingLeft={1}
      paddingRight={1}
      paddingTop={1}
      paddingBottom={1}
      backgroundColor={theme.base}
    >
      <box
        flexDirection="row"
        backgroundColor={theme.mantle}
        paddingLeft={1}
        paddingRight={1}
        paddingTop={1}
        paddingBottom={1}
        minHeight={3}
      >
        <LeftAccent color={theme.userAccent} />

        <box width={1}>
          <text> </text>
        </box>

        <box flexGrow={1} justifyContent="flex-start" alignItems="flex-start">
          <textarea
            ref={textareaRef}
            focused={!isThinking}
            placeholder={
              isThinking ? 'Esperando respuesta...' : 'Escribe aquí...'
            }
            textColor={theme.text}
            focusedTextColor={theme.text}
            cursorColor={theme.userAccent}
            backgroundColor={theme.mantle}
            focusedBackgroundColor={theme.mantle}
            wrapMode="word"
            height={3}
          />
        </box>
      </box>
    </box>
  )
}
