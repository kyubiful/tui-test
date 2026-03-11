import { theme } from '@/theme'

interface LeftAccentProps {
  color?: string
}

/**
 * LeftAccent
 *
 * Barra vertical de acento que aparece a la izquierda de los mensajes
 * y del composer en el chat.
 *
 * Usa backgroundColor en lugar de un carácter │ para que la barra se
 * estire al 100% del alto del contenedor padre sin importar cuántas
 * líneas tenga el contenido.
 */
export function LeftAccent({ color = theme.mauve }: LeftAccentProps) {
  return <box width={1} alignSelf="stretch" backgroundColor={color} />
}
