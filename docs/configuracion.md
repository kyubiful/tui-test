# DiverOS — Configuración avanzada

## Archivo de configuración principal

DiverOS se configura mediante `~/.diveros/config.toml`. A continuación se describen todas las claves disponibles:

### Sección [llm]

```toml
[llm]
provider = "ollama"          # ollama | openai | anthropic
model = "qwen3-vl:8b"        # modelo a usar para el chat
base_url = "http://localhost:11434"  # URL del servidor Ollama
temperature = 0.7            # creatividad de las respuestas (0.0 – 1.0)
max_tokens = 2048            # longitud máxima de la respuesta
```

### Sección [embeddings]

```toml
[embeddings]
provider = "ollama"          # ollama | openai
model = "qwen3-vl:8b"        # modelo de embeddings
dimensions = 1536            # dimensiones del vector (depende del modelo)
```

### Sección [vectorstore]

```toml
[vectorstore]
backend = "chromadb"         # chromadb | pgvector
url = "http://localhost:8000"
collection = "diveros-docs"
distance_fn = "cosine"       # cosine | l2 | ip
```

### Sección [ingest]

```toml
[ingest]
chunk_size = 1000            # tamaño de cada fragmento en caracteres
chunk_overlap = 200          # solapamiento entre fragmentos
supported_formats = ["md", "txt", "pdf", "html"]
docs_dir = "~/.diveros/docs"
```

### Sección [ui]

```toml
[ui]
theme = "catppuccin-mocha"   # catppuccin-mocha | catppuccin-latte | gruvbox | nord
font = "tiny"                # fuente del título ASCII
scroll_speed = 3             # líneas por scroll
show_sources = true          # mostrar fuentes en las respuestas del chat
```

## Variables de entorno

Todas las claves de configuración pueden sobreescribirse con variables de entorno usando el prefijo `DIVER_`:

```bash
DIVER_LLM_MODEL=llama3.2:3b diver
DIVER_VECTORSTORE_URL=http://mi-chroma:8000 diver
```

Las variables de entorno tienen mayor prioridad que `config.toml`.

## Múltiples perfiles

DiverOS soporta perfiles para cambiar entre configuraciones rápidamente:

```bash
diver --profile trabajo    # usa ~/.diveros/profiles/trabajo.toml
diver --profile personal   # usa ~/.diveros/profiles/personal.toml
```

## Logging y depuración

Para activar el modo verbose:

```bash
DIVER_LOG_LEVEL=debug diver
```

Los logs se almacenan en `~/.diveros/logs/` con rotación automática cada 7 días.
