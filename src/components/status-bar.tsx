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
      paddingBottom={0}
      backgroundColor={theme.surface0}
    >
      <text fg={theme.overlay1}>
        {hint ?? '↑↓ navegar  Enter seleccionar  q salir'}
      </text>
    </box>
  )
}
