import { useState, useEffect } from "react";
import { theme } from "../theme";
import { StatusBar } from "../components/status-bar";

const STEPS = [
  "Leyendo documentos",
  "Dividiendo en chunks",
  "Generando embeddings",
  "Guardando en ChromaDB",
  "Finalizando",
] as const;

const DOTS_FRAMES = ["   ", ".  ", ".. ", "..."] as const;

function StepIcon({ done, active }: { done: boolean; active: boolean }) {
  if (done) return <text fg={theme.green}>✓</text>;
  if (active) return <text fg={theme.yellow}>›</text>;
  return <text fg={theme.overlay0}>·</text>;
}

export function IngestScreen({ onDone }: { onDone: () => void }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [dots, setDots] = useState<string>("   ");

  useEffect(() => {
    let dotIndex = 0;

    const dotsTimer = setInterval(() => {
      dotIndex = (dotIndex + 1) % DOTS_FRAMES.length;
      setDots(DOTS_FRAMES[dotIndex] as string);
    }, 250);

    const stepTimer = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= STEPS.length - 1) return prev;
        return prev + 1;
      });
      setDots("   ");
      dotIndex = 0;
    }, 1200);

    const doneTimer = setTimeout(() => {
      onDone();
    }, STEPS.length * 1200 + 700);

    return () => {
      clearInterval(dotsTimer);
      clearInterval(stepTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <box
      flexDirection="column"
      flexGrow={1}
      backgroundColor={theme.base}
    >
      {/* Contenido central */}
      <box
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        flexGrow={1}
      >
        {/* Título */}
        <text fg={theme.mauve}>Ingestando documentos</text>

        {/* Paso actual con dots */}
        <box
          paddingTop={1}
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
        >
          <text fg={theme.text}>{STEPS[currentStep]}</text>
          <box width={3}>
            <text fg={theme.overlay1}>{dots}</text>
          </box>
        </box>

        {/* Lista de pasos */}
        <box flexDirection="column" paddingTop={2}>
          {STEPS.map((step, index) => {
            const done = index < currentStep;
            const active = index === currentStep;

            return (
              <box key={step} flexDirection="row" paddingBottom={0}>
                <StepIcon done={done} active={active} />
                <text fg={done ? theme.green : active ? theme.yellow : theme.overlay0}>
                  {" "}{step}
                </text>
              </box>
            );
          })}
        </box>
      </box>

      {/* Status bar */}
      <StatusBar hint="Procesando... por favor espera" />
    </box>
  );
}
