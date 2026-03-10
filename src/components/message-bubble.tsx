import { theme } from "../theme";
import { LeftAccent } from "./left-accent";

type MessageRole = "user" | "assistant";

interface MessageBubbleProps {
  role: MessageRole;
  content: string;
}

/**
 * MessageBubble
 *
 * Renderiza un mensaje del chat con el estilo correcto según el rol.
 * - "user":      fondo mantle, acento rojo (Catppuccin Red)
 * - "assistant": sin fondo especial, texto normal
 */
export function MessageBubble({ role, content }: MessageBubbleProps) {
  if (role === "user") {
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
    );
  }

  return (
    <box
      flexDirection="column"
      paddingLeft={1}
      paddingRight={1}
      paddingTop={1}
    >
      <text fg={theme.subtext1}>{content}</text>
    </box>
  );
}
