import { useState, useEffect } from "react";

export function IngestScreen({ onDone }: { onDone: () => void }) {
    const steps = [
        "Leyendo documentos",
        "Dividiendo en chunks",
        "Generando embeddings",
        "Guardando en ChromaDB",
        "Finalizando",
    ];

    const [currentStep, setCurrentStep] = useState(0);
    const [dots, setDots] = useState("   ");

    useEffect(() => {
        console.log("[ingest] Inicio del proceso dummy");

        const dotsFrames = ["   ", ".  ", ".. ", "..."];
        let i = 0;

        const dotsTimer = setInterval(() => {
            i = (i + 1) % dotsFrames.length;
            setDots(dotsFrames[i] as string);
        }, 250);

        const stepTimer = setInterval(() => {
            setCurrentStep((prev) => {
                if (prev >= steps.length - 1) return prev;
                return prev + 1;
            });
            setDots("   ");
            i = 0;
        }, 1200);

        const doneTimer = setTimeout(
            () => {
                console.log(
                    "[ingest] Documentos procesados correctamente (dummy)",
                );
                onDone();
            },
            steps.length * 1200 + 700,
        );

        return () => {
            clearInterval(dotsTimer);
            clearInterval(stepTimer);
            clearTimeout(doneTimer);
        };
    }, [onDone]);

    return (
        <box
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            flexGrow={1}
        >
            <text fg="cyan">Ingestando documentos</text>

            <box
                paddingTop={1}
                flexDirection="row"
                alignItems="center"
                justifyContent="center"
            >
                <text>{steps[currentStep]}</text>
                <box width={3}>
                    <text>{dots}</text>
                </box>
            </box>

            <box flexDirection="column" paddingTop={2}>
                {steps.map((step, index) => {
                    const done = index < currentStep;
                    const active = index === currentStep;

                    return (
                        <text
                            key={step}
                            fg={done ? "green" : active ? "yellow" : "gray"}
                        >
                            {done ? "✓" : active ? "→" : "·"} {step}
                        </text>
                    );
                })}
            </box>
        </box>
    );
}
