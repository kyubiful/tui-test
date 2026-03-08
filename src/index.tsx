import { createCliRenderer, type InputRenderable } from "@opentui/core";
import { createRoot, useKeyboard } from "@opentui/react";
import { useState } from "react";
import { ChatScreen } from "./pages/chat-screen";
import { IngestScreen } from "./pages/ingest-screen";

type Screen = "menu" | "ingest" | "chat";

function Menu({ selected }: { selected: number }) {
    return (
        <box
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            flexGrow={1}
        >
            <box justifyContent="center" alignItems="flex-end">
                <ascii-font font="tiny" text="DiverTUI" />
            </box>

            <box flexDirection="column" paddingTop={2}>
                <text fg={selected === 0 ? "green" : "white"}>
                    {selected === 0 ? "› " : "  "}Ingest documents
                </text>
                <text fg={selected === 1 ? "green" : "white"}>
                    {selected === 1 ? "› " : "  "}Open Chat
                </text>
            </box>

            <box paddingTop={2}>
                <text fg="gray">
                    Usa ↑ ↓ o Tab para moverte, Enter para seleccionar
                </text>
            </box>
        </box>
    );
}

function App() {
    const [screen, setScreen] = useState<Screen>("menu");
    const [selected, setSelected] = useState(0);

    useKeyboard((key) => {
        if (screen !== "menu") {
            return;
        }

        if (
            key.name === "up" ||
            key.name === "left" ||
            key.name === "h" ||
            key.name === "k"
        ) {
            setSelected((prev) => (prev === 0 ? 1 : 0));
        }

        if (
            key.name === "down" ||
            key.name === "right" ||
            key.name === "tab" ||
            key.name === "j" ||
            key.name === "l"
        ) {
            setSelected((prev) => (prev === 1 ? 0 : 1));
        }

        if (key.name === "return" || key.name === "enter") {
            if (selected === 0) {
                setScreen("ingest");
            } else {
                setScreen("chat");
            }
        }

        if ((key.ctrl && key.name === "c") || key.name === "esc") {
            process.exit(0);
        }
    });

    if (screen === "ingest") {
        return (
            <IngestScreen
                onDone={() => {
                    setScreen("menu");
                    setSelected(0);
                }}
            />
        );
    }

    if (screen === "chat") {
        return (
            <ChatScreen
                onExit={() => {
                    setScreen("menu");
                    setSelected(0);
                }}
            />
        );
    }

    return <Menu selected={selected} />;
}

const renderer = await createCliRenderer({ exitOnCtrlC: true });
createRoot(renderer).render(<App />);
