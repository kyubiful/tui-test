import { createCliRenderer } from "@opentui/core";
import { createRoot, useKeyboard } from "@opentui/react";
import { useState } from "react";
import { ChatScreen } from "./pages/chat-screen";
import { IngestScreen } from "./pages/ingest-screen";
import { StatusBar } from "./components/status-bar";
import { theme } from "./theme";

type Screen = "menu" | "ingest" | "chat";

const MENU_ITEMS = ["Ingest documents", "Open Chat"] as const;

function Menu({ selected }: { selected: number }) {
  return (
    <box
      flexDirection="column"
      flexGrow={1}
      backgroundColor={theme.base}
    >
      {/* Contenido centrado vertical y horizontalmente */}
      <box
        flexGrow={1}
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
      >
        {/* Título */}
        <ascii-font font="tiny" text="DiverTUI" />

        {/* Línea separadora */}
        <box justifyContent="center" paddingTop={1} paddingBottom={2}>
          <text fg={theme.surface1}>{"─".repeat(30)}</text>
        </box>

        {/* Items del menú */}
        <box flexDirection="column" alignItems="flex-start">
          {MENU_ITEMS.map((item, index) => {
            const isSelected = selected === index;
            return (
              <box key={item} flexDirection="row" paddingBottom={1}>
                <text fg={isSelected ? theme.mauve : theme.overlay1}>
                  {isSelected ? "› " : "  "}
                </text>
                <text fg={isSelected ? theme.text : theme.subtext0}>
                  {item}
                </text>
              </box>
            );
          })}
        </box>
      </box>

      {/* Status bar */}
      <StatusBar hint="↑ ↓ navegar  Enter seleccionar  q salir" />
    </box>
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [selected, setSelected] = useState(0);

  const goToMenu = () => {
    setScreen("menu");
    setSelected(0);
  };

  useKeyboard((key) => {
    if (screen !== "menu") return;

    if (
      key.name === "up" ||
      key.name === "left" ||
      key.name === "h" ||
      key.name === "k"
    ) {
      setSelected((prev) => (prev === 0 ? MENU_ITEMS.length - 1 : prev - 1));
    }

    if (
      key.name === "down" ||
      key.name === "right" ||
      key.name === "tab" ||
      key.name === "j" ||
      key.name === "l"
    ) {
      setSelected((prev) => (prev === MENU_ITEMS.length - 1 ? 0 : prev + 1));
    }

    if (key.name === "return" || key.name === "enter") {
      if (selected === 0) setScreen("ingest");
      else setScreen("chat");
    }

    if ((key.ctrl && key.name === "c") || key.name === "q") {
      process.exit(0);
    }
  });

  if (screen === "ingest") return <IngestScreen onDone={goToMenu} />;
  if (screen === "chat") return <ChatScreen onExit={goToMenu} />;

  return <Menu selected={selected} />;
}

const renderer = await createCliRenderer({ exitOnCtrlC: true });
createRoot(renderer).render(<App />);
