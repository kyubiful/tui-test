import { theme } from "../theme";

/**
 * LeftAccent
 *
 * Barra vertical de acento que aparece a la izquierda de los mensajes
 * y del composer en el chat.
 */
export function LeftAccent({ color = theme.mauve }: { color?: string }) {
  return (
    <box
      width={1}
      alignSelf="stretch"
      backgroundColor={theme.mantle}
      alignItems="center"
      justifyContent="flex-start"
    >
      <text fg={color}>│</text>
    </box>
  );
}
