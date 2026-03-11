import { theme } from '../theme'

interface StatusBarProps {
  hint?: string
}

/**
 * StatusBar
 *
 * Barra inferior con hints de teclado. Reutilizable en cualquier pantalla.
 */
export function StatusBar({ hint }: StatusBarProps) {
  return (
    <box
      paddingLeft={2}
      paddingRight={2}
      paddingTop={0}
      paddingBottom={1}
      backgroundColor={theme.base}
    >
      <text fg={theme.overlay1}>
        {hint}
      </text>
    </box>
  )
}
