import type { TextareaRenderable } from "@opentui/core";
import { useKeyboard } from "@opentui/react";
import { useRef, useState } from "react";
import { theme } from "../theme";
import { Composer } from "../components/composer";
import { MessageBubble } from "../components/message-bubble";
import { StatusBar } from "../components/status-bar";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const INITIAL_MESSAGES: Message[] = [
  {
    role: "assistant",
    content: "Hola! Estoy listo para ayudarte. Escribe tu consulta abajo.",
  },
];

function clearTextarea(textarea: TextareaRenderable) {
  if (typeof (textarea as any).setContent === "function") {
    (textarea as any).setContent("");
  } else if (typeof (textarea as any).setText === "function") {
    (textarea as any).setText("");
  } else {
    try {
      (textarea as any).plainText = "";
    } catch {
      // noop
    }
  }

  try {
    if ("cursorOffset" in textarea) {
      (textarea as any).cursorOffset = 0;
    }
  } catch {
    // noop
  }

  if (typeof (textarea as any).requestRender === "function") {
    (textarea as any).requestRender();
  }

  textarea.focus?.();
}

export function ChatScreen({ onExit }: { onExit: () => void }) {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [isThinking, setIsThinking] = useState(false);

  const textareaRef = useRef<TextareaRenderable | null>(null);

  const submit = () => {
    if (isThinking) return;

    const value = (textareaRef.current?.plainText ?? "")
      .replace(/\r\n/g, "\n")
      .replace(/\n+$/, "")
      .trim();

    if (!value) return;

    if (value.toLowerCase() === "exit") {
      onExit();
      return;
    }

    // Limpiamos en el siguiente tick para que el textarea haya procesado
    // el \n del Enter antes de que lo borremos.
    setTimeout(() => {
      const textarea = textareaRef.current;
      if (textarea) clearTextarea(textarea);
    }, 0);

    setMessages((prev) => [...prev, { role: "user", content: value }]);
    setIsThinking(true);

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Respuesta dummy a "${value}". Aquí iría la respuesta del modelo.`,
        },
      ]);
      setIsThinking(false);
      textareaRef.current?.focus?.();
    }, 1000);
  };

  useKeyboard((key) => {
    if (key.ctrl && key.name === "c") {
      process.exit(0);
      return;
    }

    if (!isThinking && key.name === "escape") {
      onExit();
      return;
    }

    if (!isThinking && (key.name === "return" || key.name === "enter")) {
      submit();
    }
  });

  return (
    <box flexGrow={1} flexDirection="column" backgroundColor={theme.base}>
      {/* Mensajes */}
      <scrollbox flexGrow={1} stickyScroll stickyStart="bottom">
        <box flexDirection="column" paddingLeft={1} paddingRight={1}>
          {messages.map((message, index) => (
            <MessageBubble
              key={`${message.role}-${index}`}
              role={message.role}
              content={message.content}
            />
          ))}

          {isThinking && (
            <box
              flexDirection="column"
              paddingLeft={1}
              paddingRight={1}
              paddingTop={1}
            >
              <text fg={theme.overlay1}>Pensando...</text>
            </box>
          )}
        </box>
      </scrollbox>

      {/* Input */}
      <Composer textareaRef={textareaRef} isThinking={isThinking} />

      {/* Hints */}
      <StatusBar hint="Enter enviar  Esc volver al menú  Ctrl+C salir" />
    </box>
  );
}
