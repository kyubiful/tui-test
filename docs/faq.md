# DiverOS — Preguntas frecuentes (FAQ)

## General

**¿Qué es DiverOS?**
DiverOS es un sistema operativo minimalista orientado a la terminal. Su filosofía es "todo en texto": no hay interfaces gráficas, ventanas ni mouse. Toda la interacción ocurre a través de DiverTUI, la interfaz de usuario construida con @opentui/react.

**¿Es de código abierto?**
Sí. DiverOS está licenciado bajo Apache 2.0. El código fuente está disponible en github.com/diverger/diveros.

**¿Funciona en Windows?**
DiverOS corre en macOS, Linux y WSL2 (Windows Subsystem for Linux). No está soportado en CMD ni PowerShell nativos.

---

## Ollama y modelos

**¿Qué modelos de Ollama puedo usar?**
Cualquier modelo disponible en Ollama es compatible. Los más recomendados para el chat son:
- `qwen3-vl:8b` — equilibrio entre calidad y velocidad (recomendado)
- `llama3.2:3b` — más rápido, ideal para hardware limitado
- `mistral:7b` — buena alternativa multilingüe

Para los embeddings se recomienda `qwen3-vl:8b` o `nomic-embed-text`.

**Ollama no está corriendo, ¿qué hago?**
Inicia Ollama antes de arrancar DiverOS:

```bash
ollama serve
# En otra terminal:
diver
```

DiverOS comprueba la conectividad con Ollama al arrancar y muestra un error si no puede conectar.

**¿Puedo usar un servidor Ollama remoto?**
Sí. Configura `base_url` en la sección `[llm]` del `config.toml`:

```toml
[llm]
base_url = "http://mi-servidor:11434"
```

---

## ChromaDB

**¿Necesito Docker para usar ChromaDB?**
DiverOS incluye un `docker-compose.yml` para arrancar ChromaDB fácilmente:

```bash
docker compose up -d
```

También puedes instalar ChromaDB directamente con `pip install chromadb` y ejecutarlo con `chroma run`.

**¿Puedo usar una instancia remota de ChromaDB?**
Sí. Ajusta `url` en la sección `[vectorstore]` del `config.toml` apuntando a tu servidor remoto.

**¿Por qué ChromaDB en lugar de otra base de datos vectorial?**
ChromaDB es simple, rápido de configurar y no requiere infraestructura pesada. Para producción con gran volumen de datos, DiverOS también soporta pgvector.

---

## Chat y respuestas

**¿Por qué el asistente no sabe algo que está en mis documentos?**
Comprueba que hayas ejecutado la ingesta después de añadir los documentos. El chat solo conoce lo que está en la base de conocimiento, no los archivos crudos.

**¿El asistente tiene memoria entre sesiones?**
No por defecto. Cada sesión de chat empieza sin historial. En futuras versiones se añadirá memoria persistente entre sesiones.

**¿Cuántos documentos puedo ingestar?**
No hay límite impuesto por DiverOS. El límite práctico depende del espacio en disco y la capacidad de ChromaDB (que soporta millones de vectores en hardware moderno).

**¿Las respuestas incluyen la fuente del documento?**
Sí, si tienes `show_sources = true` en la configuración. Aparecerá al final de cada respuesta el nombre del archivo y el fragmento utilizado.

---

## Rendimiento

**El proceso de ingesta es muy lento, ¿es normal?**
La ingesta requiere generar embeddings para cada chunk, lo cual es intensivo en CPU/GPU. Con `qwen3-vl:8b` en CPU, espera ~1-3 segundos por chunk. Para acelerar el proceso, usa una GPU compatible o elige un modelo de embeddings más ligero como `nomic-embed-text`.

**¿Cómo acelero el chat?**
Reduce el valor de `max_tokens` o usa un modelo más pequeño como `llama3.2:3b`. También puedes reducir el número de chunks recuperados ajustando `k` en la configuración del retriever.
