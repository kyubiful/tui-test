# DiverTUI

Guía de referencia para agentes de IA trabajando en este proyecto. Define el stack, convenciones, arquitectura y las skills disponibles para asistir en el desarrollo.

---

## Proyecto

**DiverTUI** es una aplicación de terminal (TUI) construida con `@opentui/react` y `Bun` que implementa un sistema RAG (Retrieval-Augmented Generation) completo para consultar documentos indexados desde la línea de comandos.

### Propósito

- Indexar documentos (texto, markdown, PDF) en ChromaDB mediante una fase de ingesta
- Consultar esos documentos en lenguaje natural desde un chat en la TUI
- Generar respuestas fundamentadas en el contexto recuperado usando modelos locales vía Ollama

---

## Stack Técnico

| Capa               | Tecnología                                           |
| ------------------ | ---------------------------------------------------- |
| **Runtime**        | Bun                                                  |
| **UI / TUI**       | `@opentui/react` + `@opentui/core` + React 19        |
| **Lenguaje**       | TypeScript 5 strict (`verbatimModuleSyntax`, ESNext) |
| **Linter**         | Biome 2 (StandardJS style, single quotes, no semis)  |
| **LLM / Embeddings** | Vercel AI SDK (`ai` + `ollama-ai-provider-v2`)     |
| **LLM Runtime**    | Ollama — modelo `qwen3-vl:8b`                        |
| **Embeddings**     | Ollama — modelo `qwen3-embedding:8b`                 |
| **Vector Store**   | ChromaDB v3                                          |
| **PDF parsing**    | `pdf-parse-new` (fork compatible con Bun)            |

---

## Arquitectura

```
src/
├── index.tsx              # Entry point — monta el Router en el renderer
├── router.tsx             # Enrutador de pantallas TUI
├── theme.ts               # Paleta de colores y tokens del tema
├── pages/
│   ├── home-screen.tsx    # Pantalla de inicio / menú
│   ├── chat-screen.tsx    # Chat con el RAG (streaming token a token)
│   ├── ingest-screen.tsx  # Ingesta de documentos con logs de progreso
│   └── docker-logs-screen.tsx  # Monitor de logs Docker
├── components/
│   ├── composer.tsx       # Input de texto del chat
│   ├── message-bubble.tsx # Burbuja de mensaje (usuario / asistente)
│   ├── left-accent.tsx    # Decorador visual lateral
│   ├── status-bar.tsx     # Barra de estado inferior
│   └── thinking-indicator.tsx  # Indicador de "pensando..."
├── rag/
│   ├── config.ts          # RAG_CONFIG — constantes y variables de entorno
│   ├── provider.ts        # Instancia del provider Ollama (Vercel AI SDK)
│   ├── embeddings.ts      # Generación de embeddings con embed()
│   ├── chroma-client.ts   # Cliente ChromaDB + helpers de colección
│   ├── vectorstore.ts     # Operaciones vectoriales (upsert, query, delete)
│   ├── chunker.ts         # Splitting de texto en chunks con overlap
│   ├── ingest.ts          # Orquestador de la fase de ingesta
│   └── query.ts           # Orquestador de la fase de consulta + streaming
└── services/
    └── docker.ts          # Servicio de monitorización de contenedores Docker
```

### Flujo RAG — Ingesta

```
Documento fuente
   ↓ chunker.ts (split + overlap)
   ↓ embeddings.ts (qwen3-embedding:8b)
   ↓ vectorstore.ts (upsert en ChromaDB)
```

### Flujo RAG — Consulta

```
Pregunta usuario
   ↓ embeddings.ts (embedding de la query)
   ↓ vectorstore.ts (similaritySearch → top-K chunks)
   ↓ query.ts (construcción del prompt con contexto)
   ↓ provider.ts (streamText con qwen3-vl:8b)
   ↓ chat-screen.tsx (consumo del stream token a token)
```

---

## Convenciones del Código

- **Imports**: usar aliases `@/*` → `./src/*` (nunca imports relativos con `../`)
- **Estilo**: Biome StandardJS — single quotes, sin semicolons, trailing commas: none
- **TypeScript**: strict mode habilitado — no `any` explícito, usar `unknown` + type guards
- **Constantes**: `as const` en objetos literales (nunca en valores primitivos aislados)
- **JSX**: usar operador ternario en lugar de `&&` para evitar renders de `0` o `false`
- **Funciones**: preferir arrow functions; evitar `forEach` (disabled en Biome)
- **Errores**: no silenciar errores; propagar con tipos explícitos
- **ChromaDB**: eliminar colecciones por **nombre** (nunca por UUID — la API v1 falla silenciosamente con UUID)
- **Scores ChromaDB**: retorna **distancia coseno** (0 = idéntico, 2 = opuesto). Filtrar con `score <= threshold` (menor es mejor)
- **Modelos reasoning** (qwen3-vl): filtrar bloques `<think>...</think>` antes de enviar tokens a la UI

---

## Comandos

```bash
bun run dev         # Inicia la TUI en modo watch
bun run lint        # Linting con Biome
bun run lint:fix    # Linting con autofix
bun run format      # Formateo con Biome
bun run check       # Lint + format check combinado
bun run check:fix   # Lint + format con autofix
```

---

## Documentos de referencia

| Archivo              | Descripción                                      |
| -------------------- | ------------------------------------------------ |
| `PRD.md`             | Product Requirements Document del sistema RAG    |
| `rag-pipeline.md`    | Documentación técnica del pipeline RAG           |
| `docs/`              | Documentos de ejemplo usados para pruebas de ingesta |

---

## Skills Disponibles

Skills que pueden invocarse para obtener instrucciones detalladas y patrones de implementación. Los agentes deben **cargar la skill correspondiente antes** de ejecutar la tarea asociada.

### Skills de Desarrollo

| Skill | Cuándo usar | Link |
| ----- | ----------- | ---- |
| **typescript** | Al implementar o refactorizar tipos, interfaces, genéricos, `const` maps, type guards, o al eliminar `any` / tipar `unknown` en `.ts`/`.tsx` | [SKILL.md](./skill/typescript/SKILL.md) |
| **vercel-react-best-practices** | Al escribir o revisar componentes React — evitar `useMemo`/`useCallback` innecesarios, patrones de React 19 | [SKILL.md](./skill/vercel-react-best-practices/SKILL.md) |
| **vercel-composition-patterns** | Al refactorizar componentes con prop proliferation, compound components, render props o diseñar APIs de componentes reutilizables | [SKILL.md](./skill/vercel-composition-patterns/SKILL.md) |
| **tailwind-4** | Al aplicar clases Tailwind CSS 4 — uso de `cn()`, variables CSS, variantes dinámicas (nunca `var()` en `className`) | [SKILL.md](./skill/tailwind-4/SKILL.md) |
| **zustand-5** | Al implementar stores con Zustand 5 — persist middleware, selectores, slices | [SKILL.md](./skill/zustand-5/SKILL.md) |
| **next-best-practices** | Al trabajar con App Router, Server Actions, RSC boundaries, streaming, metadata o route handlers en Next.js | [SKILL.md](./skill/next-best-practices/SKILL.md) |
| **error-handling-patterns** | Al implementar manejo de errores, retries, circuit breakers o degradación gradual | [SKILL.md](./skill/error-handling-patterns/SKILL.md) |
| **systematic-debugging** | Ante cualquier bug, test en rojo o comportamiento inesperado — **invocar antes de proponer cualquier fix** | [SKILL.md](./skill/systematic-debugging/SKILL.md) |
| **api-design-principles** | Al diseñar o refactorizar endpoints REST o GraphQL — naming, paginación, versionado, prevención N+1 | [SKILL.md](./skill/api-design-principles/SKILL.md) |

### Skills de Flujo de Trabajo

| Skill | Cuándo usar | Link |
| ----- | ----------- | ---- |
| **conventional-commit** | Al hacer commit de cambios al repositorio — genera mensajes de commit estandarizados siguiendo Conventional Commits | [SKILL.md](./skill/conventional-commit/SKILL.md) |

## Importante
- **Cargar la skill correspondiente antes de ejecutar la tarea asociada** — cada skill contiene instrucciones detalladas, ejemplos y mejores prácticas para tareas específicas. Esto asegura que las acciones se realicen siguiendo los estándares del proyecto y evita errores comunes.
- **No ejecutar tareas sin cargar la skill** — omitir este paso puede resultar en implementaciones que no siguen las convenciones del proyecto, introducen bugs o generan código difícil de mantener. Siempre asegúrate de revisar la skill relevante para la tarea que estás abordando.
- **No commitear sin usar la skill de Conventional Commit** — esto garantiza que el historial de commits sea claro, consistente y fácil de entender para todos los colaboradores del proyecto. Mensajes de commit mal formateados o poco descriptivos pueden dificultar la colaboración y el mantenimiento a largo plazo del código.
- **No commitear sin dejar que el usuario revise el mensaje de commit generado por la skill** — aunque la skill de Conventional Commit puede generar un mensaje de commit estandarizado, es crucial que el usuario revise y ajuste el mensaje según sea necesario para reflejar con precisión los cambios realizados. Esto asegura que el historial de commits sea informativo y útil para otros colaboradores que revisen el proyecto en el futuro.

---

## Gotchas Conocidos

1. **ChromaDB delete**: usar `collection.name` para eliminar, nunca el UUID — la API v1 falla silenciosamente con UUID
2. **ChromaDB scores**: los scores son **distancia coseno** (0 = más similar). Filtrar con `score <= threshold`
3. **Modelos reasoning** (qwen3-vl:8b): emiten bloques `<think>...</think>` antes de la respuesta real. Filtrar esos tokens antes de enviarlos a la UI
4. **pdf-parse-new**: usar este fork en lugar de `pdf-parse` — el original tiene incompatibilidades con Bun
5. **Bun + ESM**: asegurarse de usar `"type": "module"` y `verbatimModuleSyntax: true` en tsconfig
6. **JSX source**: el `jsxImportSource` apunta a `@opentui/react`, no a `react` — esto afecta el pragma JSX en todos los archivos `.tsx`
