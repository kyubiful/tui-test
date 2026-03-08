import type { TextareaRenderable } from "@opentui/core";
import { useKeyboard } from "@opentui/react";
import { useEffect, useRef, useState } from "react";

type Message = {
    role: "user" | "assistant";
    content: string;
};

function LeftAccent({
    color = "#d1b2ff",
    backgroundColor = "#141628",
}: {
    color?: string;
    backgroundColor?: string;
}) {
    return (
        <box
            width={1}
            alignSelf="stretch"
            backgroundColor={backgroundColor}
            alignItems="center"
            justifyContent="flex-start"
        >
            <text fg={color}>│</text>
        </box>
    );
}

function UserMessage({ content }: { content: string }) {
    return (
        <box
            flexDirection="row"
            backgroundColor="#141628"
            marginTop={1}
            paddingLeft={1}
            paddingRight={1}
            paddingTop={1}
            paddingBottom={1}
        >
            <LeftAccent color="#ff6b6b" backgroundColor="#141628" />

            <box width={1}>
                <text> </text>
            </box>

            <box flexGrow={1}>
                <text fg="#dfe3ff">{content}</text>
            </box>
        </box>
    );
}

function Composer({
    textareaRef,
    isThinking,
}: {
    textareaRef: React.RefObject<TextareaRenderable | null>;
    isThinking: boolean;
}) {
    useEffect(() => {
        if (!isThinking) {
            textareaRef.current?.focus?.();
        }
    }, [isThinking, textareaRef]);

    return (
        <box
            paddingLeft={1}
            paddingRight={1}
            paddingTop={1}
            paddingBottom={1}
            backgroundColor="#1b1d33"
        >
            <box
                flexDirection="row"
                backgroundColor="#141628"
                paddingLeft={1}
                paddingRight={1}
                paddingTop={1}
                paddingBottom={1}
                minHeight={3}
            >
                <LeftAccent color="#d1b2ff" backgroundColor="#141628" />

                <box width={1}>
                    <text> </text>
                </box>

                <box
                    flexGrow={1}
                    justifyContent="flex-start"
                    alignItems="flex-start"
                >
                    <textarea
                        ref={textareaRef}
                        focused={!isThinking}
                        placeholder={
                            isThinking
                                ? "Esperando respuesta..."
                                : "Escribe aquí..."
                        }
                        textColor="#dfe3ff"
                        focusedTextColor="#dfe3ff"
                        cursorColor="#d1b2ff"
                        backgroundColor="#141628"
                        focusedBackgroundColor="#141628"
                        wrapMode="word"
                        height={3}
                    />
                </box>
            </box>
        </box>
    );
}

export function ChatScreen({ onExit }: { onExit: () => void }) {
    const [messages, setMessages] = useState<Message[]>([
        {
            role: "assistant",
            content: "Hello! I'm ready to help with your coding tasks.",
        },
    ]);
    const [isThinking, setIsThinking] = useState(false);

    const textareaRef = useRef<TextareaRenderable | null>(null);

    const readTextareaValue = () => {
        return textareaRef.current?.plainText ?? "";
    };

    const clearTextarea = () => {
        const textarea = textareaRef.current;
        if (!textarea) return;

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
    };

    const submit = (raw?: string) => {
        if (isThinking) return;

        const value = (raw ?? readTextareaValue())
            .replace(/\r\n/g, "\n")
            .replace(/\n+$/, "")
            .trim();

        if (!value) {
            clearTextarea();
            return;
        }

        if (value.toLowerCase() === "exit") {
            clearTextarea();
            onExit();
            return;
        }

        setMessages((prev) => [...prev, { role: "user", content: value }]);
        clearTextarea();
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
        <box flexGrow={1} flexDirection="column" backgroundColor="#1b1d33">
            <scrollbox flexGrow={1}>
                <box flexDirection="column" paddingLeft={1} paddingRight={1}>
                    {messages.map((message, index) => {
                        if (message.role === "user") {
                            return (
                                <UserMessage
                                    key={`${message.role}-${index}`}
                                    content={message.content}
                                />
                            );
                        }

                        return (
                            <box
                                key={`${message.role}-${index}`}
                                flexDirection="column"
                                paddingLeft={1}
                                paddingRight={1}
                                paddingTop={1}
                            >
                                <text fg="#dfe3ff">{message.content}</text>
                            </box>
                        );
                    })}

                    {isThinking && (
                        <box
                            flexDirection="column"
                            paddingLeft={1}
                            paddingRight={1}
                            paddingTop={1}
                        >
                            <text fg="#8e93b5">Pensando...</text>
                        </box>
                    )}
                </box>
            </scrollbox>

            <Composer textareaRef={textareaRef} isThinking={isThinking} />
        </box>
    );
}
