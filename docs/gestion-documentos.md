# DiverOS — Gestión de documentos y base de conocimiento

## ¿Qué es la base de conocimiento?

La base de conocimiento de DiverOS es una base de datos vectorial (ChromaDB) que almacena fragmentos de tus documentos junto con sus representaciones semánticas (embeddings). Esto permite al asistente de chat encontrar información relevante aunque no uses las palabras exactas que aparecen en el documento original.

## Proceso de ingesta

Cuando seleccionas **Ingest documents** en el menú principal, DiverOS ejecuta el siguiente pipeline:

1. **Lectura de documentos**: escanea el directorio configurado (`docs_dir`) buscando archivos en los formatos soportados (`.md`, `.txt`, `.pdf`, `.html`).

2. **División en chunks**: cada documento se divide en fragmentos de tamaño configurable (`chunk_size = 1000` caracteres por defecto) con solapamiento (`chunk_overlap = 200`) para no perder contexto en los cortes.

3. **Generación de embeddings**: cada fragmento se convierte en un vector numérico usando el modelo de embeddings configurado (por defecto `qwen3-vl:8b` vía Ollama).

4. **Guardado en ChromaDB**: los vectores y el texto original se almacenan en la colección configurada con sus metadatos (nombre del archivo, número de chunk, fecha de ingesta).

5. **Finalización**: se actualiza el índice y se notifica el número de chunks procesados.

## Añadir documentos

Coloca tus archivos en el directorio de documentos:

```bash
cp mi-documento.pdf ~/.diveros/docs/
cp notas.md ~/.diveros/docs/
```

Luego inicia la ingesta desde la TUI o por línea de comandos:

```bash
diver ingest
```

## Reingestar documentos

Si modificas un documento ya ingestado, necesitas reingestarlo para actualizar los embeddings:

```bash
diver ingest --force     # reimporta todos los documentos
diver ingest --file notas.md  # reimporta solo un archivo
```

## Ver el estado de la base de conocimiento

```bash
diver db status
# Colección: diveros-docs
# Documentos: 12
# Chunks totales: 147
# Tamaño en disco: 8.3 MB
# Última ingesta: 2026-03-10 14:22:01
```

## Limpiar la base de conocimiento

Para eliminar todos los datos y empezar de cero:

```bash
diver db reset
# ¡Advertencia! Esta acción eliminará todos los embeddings almacenados.
# ¿Confirmar? [s/N]
```

## Formatos soportados

| Formato | Extensión | Loader |
|---------|-----------|--------|
| Markdown | `.md` | MarkdownLoader |
| Texto plano | `.txt` | TextLoader |
| PDF | `.pdf` | PDFLoader |
| HTML | `.html` | HTMLLoader |

## Consejos para mejores resultados

- **Documenta con claridad**: los documentos bien estructurados con títulos y secciones producen mejores resultados de búsqueda.
- **Ajusta el chunk_size**: para documentos técnicos densos, un chunk_size menor (500-700) suele dar mejores resultados. Para narrativa o prosa, valores mayores (1200-1500) funcionan mejor.
- **Usa chunk_overlap**: un solapamiento de al menos el 20% del chunk_size evita perder contexto en los bordes de los fragmentos.
